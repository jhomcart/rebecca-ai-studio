package dev.mobilecodex.app;

import org.junit.Test;
import java.nio.charset.StandardCharsets;
import java.util.List;
import static org.junit.Assert.*;

public class SafSnapshotImporterTest {
    @Test public void computesGitBlobAndTreeShaForKnownSnapshot() throws Exception {
        byte[] bytes = "hello\n".getBytes(StandardCharsets.UTF_8);
        String blob = SafSnapshotImporter.gitObjectSha("blob", bytes);
        assertEquals("ce013625030ba8dba906f756967f9e9ca394464a", blob);
        String tree = SafSnapshotImporter.computeTreeSha(List.of(
            new SafSnapshotImporter.Entry("hello.txt", blob, "100644")
        ));
        assertEquals("aaa96ced2d9a1c8e72c56b253a0e2fe78393feb7", tree);
    }

    @Test public void computesNestedTreeShaAndSortsDirectoryEntries() throws Exception {
        byte[] a = "a".getBytes(StandardCharsets.UTF_8);
        byte[] b = "b".getBytes(StandardCharsets.UTF_8);
        String aSha = SafSnapshotImporter.gitObjectSha("blob", a);
        String bSha = SafSnapshotImporter.gitObjectSha("blob", b);
        String tree = SafSnapshotImporter.computeTreeSha(List.of(
            new SafSnapshotImporter.Entry("z.txt", bSha, "100644"),
            new SafSnapshotImporter.Entry("folder/a.txt", aSha, "100644")
        ));
        assertEquals("3bd668a5538f183aebcd634269b57d08bb661801", tree);
    }
}
