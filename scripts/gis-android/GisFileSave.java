package vn.gis.cad;
import android.app.Activity;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.DocumentsContract;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.InputStream;
import java.io.OutputStream;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.Locale;
import java.nio.charset.StandardCharsets;

@CapacitorPlugin(name="GisFileSave")
public class GisFileSave extends Plugin {
 static final int MAX_BYTES=100*1024*1024;
 static byte[] checkedPayload(String name,String data,int expected) throws Exception {
  if(name==null||name.isEmpty()||name.contains("/")||name.contains("\\")||name.indexOf('\0')>=0||expected<=0||expected>MAX_BYTES||data==null||data.isEmpty()||data.length()>140000000)throw new Exception("Invalid export payload");
  byte[] bytes=Base64.decode(data,Base64.DEFAULT);
  if(bytes.length!=expected)throw new Exception("Export byte count mismatch");
  String lower=name.toLowerCase(Locale.ROOT);
  if(lower.endsWith(".pdf")&&(bytes.length<5||!new String(bytes,0,5,StandardCharsets.US_ASCII).equals("%PDF-")))throw new Exception("Invalid PDF header");
  if(lower.endsWith(".dxf")){
   String tail=new String(bytes,Math.max(0,bytes.length-64),Math.min(64,bytes.length),StandardCharsets.US_ASCII).trim();
   if(!tail.endsWith("EOF"))throw new Exception("Invalid DXF ending");
  }
  if(!lower.endsWith(".pdf")&&!lower.endsWith(".dxf"))throw new Exception("Unsupported export format");
  return bytes;
 }
 static String hex(byte[] data){StringBuilder b=new StringBuilder();for(byte x:data)b.append(String.format(Locale.ROOT,"%02x",x&255));return b.toString();}
 static String writeAndVerify(ContentResolver resolver,Uri uri,byte[] bytes) throws Exception {
  if(bytes.length==0)throw new Exception("Empty file");
  try(OutputStream out=resolver.openOutputStream(uri,"wt")){
   if(out==null)throw new Exception("Missing output stream");
   out.write(bytes);out.flush();
  }
  MessageDigest digest=MessageDigest.getInstance("SHA-256");long count=0;
  try(InputStream in=resolver.openInputStream(uri)){
   if(in==null)throw new Exception("Missing verification stream");
   byte[] buffer=new byte[65536];int n;while((n=in.read(buffer))!=-1){if(n==0)continue;count+=n;if(count>bytes.length)throw new Exception("Stored file too large");digest.update(buffer,0,n);}
  }
  byte[] actual=digest.digest(),expected=MessageDigest.getInstance("SHA-256").digest(bytes);
  if(count!=bytes.length||!Arrays.equals(actual,expected))throw new Exception("Stored file verification failed");
  return hex(actual);
 }
 static String displayName(ContentResolver resolver,Uri uri,String fallback){
  try(Cursor c=resolver.query(uri,new String[]{OpenableColumns.DISPLAY_NAME},null,null,null)){if(c!=null&&c.moveToFirst()){String n=c.getString(0);if(n!=null&&!n.isEmpty())return n;}}catch(Exception ignored){}
  return fallback;
 }
 static JSObject saveDownloads(Context context,String name,String mime,byte[] bytes) throws Exception {
  if(Build.VERSION.SDK_INT<29)throw new Exception("Downloads requires Android 10");
  ContentResolver resolver=context.getContentResolver();ContentValues values=new ContentValues();
  values.put(MediaStore.MediaColumns.DISPLAY_NAME,name);values.put(MediaStore.MediaColumns.MIME_TYPE,mime);
  values.put(MediaStore.MediaColumns.RELATIVE_PATH,Environment.DIRECTORY_DOWNLOADS+"/GIS CAD");
  values.put(MediaStore.MediaColumns.IS_PENDING,1);
  Uri uri=resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI,values);
  if(uri==null)throw new Exception("Could not create download");
  try{
   String hash=writeAndVerify(resolver,uri,bytes);
   ContentValues publish=new ContentValues();publish.put(MediaStore.MediaColumns.IS_PENDING,0);
   if(resolver.update(uri,publish,null,null)!=1)throw new Exception("Could not publish download");
   String actualName=displayName(resolver,uri,name);JSObject response=new JSObject();
   response.put("saved",true);response.put("name",actualName);response.put("path","Downloads/GIS CAD/"+actualName);response.put("bytes",bytes.length);response.put("sha256",hash);response.put("uri",uri.toString());return response;
  }catch(Exception e){try{resolver.delete(uri,null,null);}catch(Exception ignored){}throw e;}
 }
 @PluginMethod public void save(PluginCall call){
  try{
   String name=call.getString("name","drawing.pdf"),mime=call.getString("mime","application/octet-stream");
   Integer expected=call.getInt("bytes",0);byte[] bytes=checkedPayload(name,call.getString("data",""),expected);
   if(Build.VERSION.SDK_INT>=29&&!Boolean.TRUE.equals(call.getBoolean("chooseLocation",false))){
    call.resolve(saveDownloads(getContext(),name,mime,bytes));return;
   }
   Intent intent=new Intent(Intent.ACTION_CREATE_DOCUMENT);intent.addCategory(Intent.CATEGORY_OPENABLE);intent.setType(mime);intent.putExtra(Intent.EXTRA_TITLE,name);
   startActivityForResult(call,intent,"saveResult");
  }catch(Exception e){call.reject("Could not save verified file",e);}
 }
 @ActivityCallback private void saveResult(PluginCall call,ActivityResult result){
  if(call==null)return;
  if(result.getResultCode()!=Activity.RESULT_OK||result.getData()==null){JSObject out=new JSObject();out.put("saved",false);call.resolve(out);return;}
  Uri uri=result.getData().getData();if(uri==null){call.reject("Missing destination");return;}
  ContentResolver resolver=getContext().getContentResolver();
  try{
   String name=call.getString("name","drawing.pdf");byte[] bytes=checkedPayload(name,call.getString("data",""),call.getInt("bytes",0));
   String hash=writeAndVerify(resolver,uri,bytes),actual=displayName(resolver,uri,name);JSObject response=new JSObject();
   response.put("saved",true);response.put("name",actual);response.put("path",actual+" (selected location)");response.put("bytes",bytes.length);response.put("sha256",hash);response.put("uri",uri.toString());call.resolve(response);
  }catch(Exception e){try{DocumentsContract.deleteDocument(resolver,uri);}catch(Exception ignored){}call.reject("Could not save verified file",e);}
 }
}
