package vn.gis.cad;
import android.content.Context;
import android.net.Uri;
import android.util.Base64;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;
import com.getcapacitor.JSObject;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.io.ByteArrayOutputStream;
@RunWith(AndroidJUnit4.class)
public class GisFileSaveTest {
 @Test public void savesPdfAndDxfBytesInRealDownloads() throws Exception {
  Context context=InstrumentationRegistry.getInstrumentation().getTargetContext();
  String[] names={"GIS-test.pdf","GIS-test.dxf"};
  String[] mimes={"application/pdf","application/dxf"};
  String[] payloads={"%PDF-1.4\nGIS save smoke test\n%%EOF\n","0\nSECTION\n2\nENTITIES\n0\nENDSEC\n0\nEOF\n"};
  for(int i=0;i<names.length;i++){
   byte[] expected=payloads[i].getBytes(StandardCharsets.US_ASCII);
   byte[] decoded=GisFileSave.checkedPayload(names[i],Base64.encodeToString(expected,Base64.NO_WRAP),expected.length);
   JSObject result=GisFileSave.saveDownloads(context,names[i],mimes[i],decoded);
   Uri uri=Uri.parse(result.getString("uri"));
   try{
    assertTrue(result.getBoolean("saved"));assertEquals(expected.length,result.getInt("bytes"));assertTrue(result.getString("sha256").length()==64);
    ByteArrayOutputStream actual=new ByteArrayOutputStream();try(InputStream in=context.getContentResolver().openInputStream(uri)){assertNotNull(in);byte[] buffer=new byte[256];int n;while((n=in.read(buffer))!=-1)actual.write(buffer,0,n);}
    assertArrayEquals(expected,actual.toByteArray());
   }finally{context.getContentResolver().delete(uri,null,null);}
  }
 }
 @Test public void rejectsEmptyAndTruncatedPayloads() throws Exception {
  try{GisFileSave.checkedPayload("empty.pdf","",0);fail("Accepted empty");}catch(Exception expected){}
  try{GisFileSave.checkedPayload("short.dxf",Base64.encodeToString("0\nEOF".getBytes(StandardCharsets.US_ASCII),Base64.NO_WRAP),99);fail("Accepted wrong length");}catch(Exception expected){}
 }
}
