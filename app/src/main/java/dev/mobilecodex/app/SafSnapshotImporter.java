package dev.mobilecodex.app;

import android.content.Context;
import android.net.Uri;
import androidx.documentfile.provider.DocumentFile;
import dev.mobilecodex.app.core.WorkspacePath;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;

/** Safe, non-overwriting writer for a manifest-verified Git snapshot on an Android SAF tree. */
final class SafSnapshotImporter {
    static final int MAX_FILE_BYTES = 32 * 1024 * 1024;
    private final Context context;
    private final DocumentFile selectedTree;
    private final String folderName, expectedTreeSha;
    private final LinkedHashMap<String, Entry> entries = new LinkedHashMap<>();
    private final Map<String, DocumentFile> directories = new HashMap<>();
    private final Set<String> written = new HashSet<>();
    private DocumentFile projectRoot;

    SafSnapshotImporter(Context context, Uri treeUri, String folderName, JSONArray manifest, String expectedTreeSha) throws Exception {
        this.context = context.getApplicationContext();
        if (treeUri == null || !"content".equals(treeUri.getScheme())) throw new IOException("Invalid SAF folder");
        WorkspacePath.checkName(folderName);
        if (!hex40(expectedTreeSha)) throw new IOException("Invalid expected Git tree SHA");
        DocumentFile root = DocumentFile.fromTreeUri(this.context, treeUri);
        if (root == null || !root.isDirectory() || !root.canWrite()) throw new IOException("Selected SAF folder is not writable");
        this.selectedTree = root;
        this.folderName = folderName;
        this.expectedTreeSha = expectedTreeSha.toLowerCase(Locale.ROOT);
        for (int i = 0; i < manifest.length(); i++) {
            JSONObject item = manifest.getJSONObject(i);
            String path = item.getString("path");
            String sha = item.getString("sha").toLowerCase(Locale.ROOT);
            String mode = item.optString("mode", "100644");
            String type = item.optString("type", "blob");
            validatePath(path);
            if (!hex40(sha) || !("100644".equals(mode) || "100755".equals(mode)) || !"blob".equals(type))
                throw new IOException("Unsupported manifest entry: " + path);
            if (entries.put(path, new Entry(path, sha, mode)) != null) throw new IOException("Duplicate manifest path: " + path);
        }
        if (entries.isEmpty()) throw new IOException("Snapshot manifest is empty");
        if (entries.size() > 5000) throw new IOException("Snapshot manifest exceeds 5,000 files");
        for (String path : entries.keySet()) {
            String parent = WorkspacePath.parent(path);
            while (!parent.isEmpty()) {
                if (entries.containsKey(parent)) throw new IOException("Manifest file is also a directory: " + parent);
                parent = WorkspacePath.parent(parent);
            }
        }
        if (!computeTreeSha(entries.values()).equals(this.expectedTreeSha))
            throw new IOException("Manifest does not produce the expected Git tree SHA");
    }

    synchronized JSONObject writeFile(String path, String base64) throws Exception {
        Entry entry = entries.get(path);
        if (entry == null) throw new IOException("File is not in the approved snapshot: " + path);
        rootFolder();
        if (written.contains(path)) return new JSONObject().put("path", path).put("sha", entry.sha).put("skipped", true);
        if (base64 == null || base64.length() > ((MAX_FILE_BYTES + 2) / 3) * 4 + 16)
            throw new IOException("Encoded file exceeds the import limit: " + path);
        byte[] bytes;
        try { bytes = android.util.Base64.decode(base64, android.util.Base64.DEFAULT); }
        catch (IllegalArgumentException e) { throw new IOException("Invalid Base64 file content: " + path, e); }
        if (bytes.length > MAX_FILE_BYTES) throw new IOException("File exceeds 32 MiB: " + path);
        if (!gitObjectSha("blob", bytes).equals(entry.sha)) throw new IOException("Git blob SHA mismatch before writing: " + path);

        DocumentFile parent = ensureDirectory(WorkspacePath.parent(path));
        String name = WorkspacePath.name(path);
        if (parent.findFile(name) != null) throw new IOException("Refusing to overwrite existing destination: " + path);
        DocumentFile created = parent.createFile("application/octet-stream", name);
        if (created == null) throw new IOException("Could not create destination file: " + path);
        boolean valid = false;
        try {
            try (OutputStream out = context.getContentResolver().openOutputStream(created.getUri(), "w")) {
                if (out == null) throw new IOException("Could not open destination: " + path);
                out.write(bytes); out.flush();
            }
            byte[] saved = readAll(created.getUri());
            if (!gitObjectSha("blob", saved).equals(entry.sha)) throw new IOException("Git blob SHA mismatch after writing: " + path);
            written.add(path); valid = true;
            return new JSONObject().put("path", path).put("sha", entry.sha).put("bytes", saved.length);
        } finally { if (!valid) created.delete(); }
    }

    synchronized int existingCount() { return written.size(); }

    synchronized JSONObject finish() throws Exception {
        if (written.size() != entries.size()) throw new IOException("Snapshot incomplete: " + written.size() + "/" + entries.size());
        verifyExactContents();
        for (Entry entry : entries.values()) {
            DocumentFile file = findFile(entry.path);
            if (file == null || !file.isFile()) throw new IOException("Destination file missing: " + entry.path);
            if (!gitObjectSha("blob", readAll(file.getUri())).equals(entry.sha))
                throw new IOException("Destination verification failed: " + entry.path);
        }
        String treeSha = computeTreeSha(entries.values());
        if (!treeSha.equals(expectedTreeSha)) throw new IOException("Git tree SHA mismatch");
        return new JSONObject().put("ok", true).put("files", entries.size()).put("treeSha", treeSha).put("destination", folderName);
    }

    private DocumentFile rootFolder() throws IOException {
        if (projectRoot != null && projectRoot.exists()) return projectRoot;
        DocumentFile existing = selectedTree.findFile(folderName);
        if (existing != null) {
            if (!existing.isDirectory()) throw new IOException("Destination exists but is not a folder: " + folderName);
            projectRoot = existing;
            directories.put("", projectRoot);
            adoptExisting(projectRoot, "", expectedDirectories());
            return projectRoot;
        }
        projectRoot = selectedTree.createDirectory(folderName);
        if (projectRoot == null) throw new IOException("Could not create destination folder: " + folderName);
        directories.put("", projectRoot);
        return projectRoot;
    }

    private DocumentFile ensureDirectory(String relative) throws IOException {
        DocumentFile current = rootFolder();
        if (relative.isEmpty()) return current;
        StringBuilder key = new StringBuilder();
        for (String part : relative.split("/")) {
            if (key.length() > 0) key.append('/');
            key.append(part);
            DocumentFile next = directories.get(key.toString());
            if (next == null || !next.exists()) {
                next = current.findFile(part);
                if (next != null && !next.isDirectory()) throw new IOException("File blocks directory: " + key);
                if (next == null) next = current.createDirectory(part);
                if (next == null) throw new IOException("Could not create directory: " + key);
                directories.put(key.toString(), next);
            }
            current = next;
        }
        return current;
    }

    private Set<String> expectedDirectories() {
        Set<String> expected = new HashSet<>();
        for (String path : entries.keySet()) {
            String parent = WorkspacePath.parent(path);
            while (!parent.isEmpty()) { expected.add(parent); parent = WorkspacePath.parent(parent); }
        }
        return expected;
    }

    private void adoptExisting(DocumentFile directory, String prefix, Set<String> expectedDirectories) throws Exception {
        for (DocumentFile child : directory.listFiles()) {
            String name = child.getName();
            if (name == null || name.isBlank() || name.contains("/") || name.contains("\\\\"))
                throw new IOException("Existing destination contains an invalid item name");
            String path = prefix.isEmpty() ? name : prefix + "/" + name;
            if (child.isDirectory()) {
                if (!expectedDirectories.contains(path)) throw new IOException("Unexpected existing directory: " + path);
                directories.put(path, child);
                adoptExisting(child, path, expectedDirectories);
            } else if (child.isFile()) {
                Entry entry = entries.get(path);
                if (entry == null) throw new IOException("Unexpected existing file: " + path);
                if (!gitObjectSha("blob", readAll(child.getUri())).equals(entry.sha))
                    throw new IOException("Existing file does not match the snapshot: " + path);
                written.add(path);
            } else throw new IOException("Existing destination contains an unsupported item: " + path);
        }
    }

    private void verifyExactContents() throws IOException {
        Set<String> expectedFiles = new HashSet<>(entries.keySet());
        Set<String> expectedDirectories = expectedDirectories();
        Set<String> actualFiles = new HashSet<>(), actualDirectories = new HashSet<>();
        collectContents(rootFolder(), "", expectedFiles, expectedDirectories, actualFiles, actualDirectories);
        if (!actualFiles.equals(expectedFiles) || !actualDirectories.equals(expectedDirectories))
            throw new IOException("Destination contains missing or unexpected files/folders");
    }

    private void collectContents(DocumentFile directory, String prefix, Set<String> expectedFiles,
            Set<String> expectedDirectories, Set<String> actualFiles, Set<String> actualDirectories) throws IOException {
        for (DocumentFile child : directory.listFiles()) {
            String name = child.getName();
            if (name == null || name.isBlank() || name.contains("/") || name.contains("\\"))
                throw new IOException("Destination contains an invalid item name");
            String path = prefix.isEmpty() ? name : prefix + "/" + name;
            if (child.isDirectory()) {
                if (!expectedDirectories.contains(path)) throw new IOException("Unexpected destination directory: " + path);
                actualDirectories.add(path);
                collectContents(child, path, expectedFiles, expectedDirectories, actualFiles, actualDirectories);
            } else if (child.isFile()) {
                if (!expectedFiles.contains(path)) throw new IOException("Unexpected destination file: " + path);
                actualFiles.add(path);
            } else throw new IOException("Destination contains an unsupported item: " + path);
        }
    }

    private DocumentFile findFile(String path) throws IOException {
        return ensureDirectory(WorkspacePath.parent(path)).findFile(WorkspacePath.name(path));
    }

    private byte[] readAll(Uri uri) throws IOException {
        try (InputStream in = context.getContentResolver().openInputStream(uri)) {
            if (in == null) throw new IOException("Could not read destination file");
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buffer = new byte[8192]; int count;
            while ((count = in.read(buffer)) != -1) {
                if (out.size() + count > MAX_FILE_BYTES) throw new IOException("Destination file exceeds verification limit");
                out.write(buffer, 0, count);
            }
            return out.toByteArray();
        }
    }

    static String computeTreeSha(Collection<Entry> entries) throws Exception {
        TreeNode root = new TreeNode();
        for (Entry entry : entries) {
            String[] parts = entry.path.split("/");
            TreeNode node = root;
            for (int i = 0; i < parts.length - 1; i++) node = node.directories.computeIfAbsent(parts[i], k -> new TreeNode());
            node.files.put(parts[parts.length - 1], entry);
        }
        return hashTree(root);
    }

    private static String hashTree(TreeNode node) throws Exception {
        List<TreeItem> items = new ArrayList<>();
        for (Map.Entry<String, Entry> file : node.files.entrySet()) items.add(new TreeItem(file.getKey(), false, file.getValue().mode, file.getValue().sha));
        for (Map.Entry<String, TreeNode> dir : node.directories.entrySet()) items.add(new TreeItem(dir.getKey(), true, "40000", hashTree(dir.getValue())));
        items.sort((a,b) -> compareGitNames(a.name + (a.directory ? "/" : ""), b.name + (b.directory ? "/" : "")));
        ByteArrayOutputStream body = new ByteArrayOutputStream();
        for (TreeItem item : items) {
            body.write((item.mode + " " + item.name).getBytes(StandardCharsets.UTF_8));
            body.write(0); body.write(hexBytes(item.sha));
        }
        return gitObjectSha("tree", body.toByteArray());
    }

    private static int compareGitNames(String a, String b) {
        byte[] x=a.getBytes(StandardCharsets.UTF_8), y=b.getBytes(StandardCharsets.UTF_8);
        for (int i=0;i<Math.min(x.length,y.length);i++) { int d=(x[i]&255)-(y[i]&255); if(d!=0)return d; }
        return x.length-y.length;
    }
    static String gitObjectSha(String type, byte[] bytes) throws Exception {
        MessageDigest md=MessageDigest.getInstance("SHA-1");
        md.update((type+" "+bytes.length+"\0").getBytes(StandardCharsets.UTF_8)); md.update(bytes); return hex(md.digest());
    }
    private static byte[] hexBytes(String value) {
        byte[] out=new byte[value.length()/2];
        for(int i=0;i<out.length;i++) out[i]=(byte)Integer.parseInt(value.substring(i*2,i*2+2),16);
        return out;
    }
    private static String hex(byte[] value) {
        StringBuilder out=new StringBuilder();
        for(byte b:value) out.append(String.format(Locale.ROOT,"%02x",b&255));
        return out.toString();
    }
    private static boolean hex40(String value) { return value!=null && value.matches("(?i)[0-9a-f]{40}"); }
    private static void validatePath(String path) throws IOException {
        if(path==null || path.isBlank() || path.startsWith("/") || path.indexOf('\\')>=0 || path.indexOf('\0')>=0)
            throw new IOException("Invalid snapshot path");
        for(String part:path.split("/",-1)) {
            if(part.isBlank() || part.equals(".") || part.equals("..") || part.chars().anyMatch(c->c<32))
                throw new IOException("Unsafe snapshot path: "+path);
        }
        if(path.split("/").length>64) throw new IOException("Snapshot path is too deep: "+path);
    }
    static final class Entry {
        final String path, sha, mode;
        Entry(String path,String sha,String mode){this.path=path;this.sha=sha;this.mode=mode;}
    }
    private static final class TreeNode {
        final Map<String,TreeNode> directories=new HashMap<>();
        final Map<String,Entry> files=new HashMap<>();
    }
    private static final class TreeItem {
        final String name,mode,sha; final boolean directory;
        TreeItem(String name,boolean directory,String mode,String sha){this.name=name;this.directory=directory;this.mode=mode;this.sha=sha;}
    }
}
