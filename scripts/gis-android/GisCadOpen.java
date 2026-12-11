package vn.gis.cad;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.provider.OpenableColumns;
import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.InputStream;
import java.io.ByteArrayOutputStream;
import java.util.Locale;

@CapacitorPlugin(name="GisCadOpen")
public class GisCadOpen extends Plugin {
 static final long MAX_BYTES=100L*1024*1024;
 static final int CHUNK=512*1024;
 static String kind(String name){
  String n=name.toLowerCase(Locale.ROOT);
  if(n.endsWith(".dwg")||n.endsWith(".dxf"))return "2D";
  if(n.endsWith(".step")||n.endsWith(".stp")||n.endsWith(".iges")||n.endsWith(".igs")||n.endsWith(".stl"))return "3D";
  return "";
 }
 static String suffixForMime(String mime){
  if(mime==null)return "";
  switch(mime.toLowerCase(Locale.ROOT)){
   case "image/vnd.dwg":case "application/dwg":case "application/x-dwg":case "image/x-dwg":return ".dwg";
   case "image/vnd.dxf":case "application/dxf":case "application/x-dxf":case "image/x-dxf":return ".dxf";
   case "model/step":case "application/step":case "application/x-step":return ".step";
   case "model/iges":case "application/iges":case "application/x-iges":return ".iges";
   case "model/stl":case "application/sla":case "application/vnd.ms-pki.stl":case "application/x-stl":return ".stl";
   default:return "";
  }
 }
 static Uri intentUri(Intent intent){
  if(Intent.ACTION_VIEW.equals(intent.getAction()))return intent.getData();
  if(Intent.ACTION_SEND.equals(intent.getAction())){
   Object value=intent.getParcelableExtra(Intent.EXTRA_STREAM);
   if(value instanceof Uri)return (Uri)value;
   if(intent.getClipData()!=null&&intent.getClipData().getItemCount()==1)return intent.getClipData().getItemAt(0).getUri();
  }
  return null;
 }
 static String resolveName(Context context,Uri uri,String mime) throws Exception{
  String name=null;long size=-1;
  try(Cursor c=context.getContentResolver().query(uri,new String[]{OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE},null,null,null)){
   if(c!=null&&c.moveToFirst()){name=c.getString(0);if(!c.isNull(1))size=c.getLong(1);}
  }catch(Exception ignored){}
  if(size>MAX_BYTES||size==0)throw new Exception("Unsupported file size");
  if(name==null||name.trim().isEmpty())name=uri.getLastPathSegment();
  if(name==null||name.trim().isEmpty())name="drawing";
  name=name.replaceAll("[\\\\/\\p{Cntrl}]","_");
  if(kind(name).isEmpty()&&!name.contains("."))name+=suffixForMime(mime);
  if(kind(name).isEmpty())throw new Exception("Unsupported CAD filename");
  return name;
 }
 private InputStream stream;
 private long readBytes;
 private void closeStream(){if(stream!=null){try{stream.close();}catch(Exception ignored){}stream=null;}readBytes=0;}
 @PluginMethod public void next(PluginCall call){
  if(stream!=null){call.reject("CAD transfer in progress");return;}
  Intent intent=((MainActivity)getActivity()).takeCadIntent();
  JSObject result=new JSObject();
  if(intent==null){result.put("available",false);call.resolve(result);return;}
  try{
   Uri uri=intentUri(intent);
   // Only read content URIs granted by the originating provider. Never open raw paths, URLs, or this app's private provider.
   if(uri==null||!"content".equals(uri.getScheme())||uri.getAuthority()==null||uri.getAuthority().startsWith(getContext().getPackageName()+"."))throw new Exception("Unsupported file URI");
   String name=resolveName(getContext(),uri,intent.getType());
   stream=getContext().getContentResolver().openInputStream(uri);
   if(stream==null)throw new Exception("Cannot read CAD file");
   readBytes=0;result.put("available",true);result.put("name",name);result.put("kind",kind(name));call.resolve(result);
  }catch(Exception e){closeStream();call.reject("Cannot open CAD file",e);}
 }
 @PluginMethod public void readChunk(PluginCall call){
  if(stream==null){call.reject("No CAD transfer");return;}
  try{
   byte[] buf=new byte[CHUNK];int n=0;while(n<buf.length){int k=stream.read(buf,n,buf.length-n);if(k<0)break;if(k==0)throw new Exception("Empty read");n+=k;}
   readBytes+=n;if(readBytes>MAX_BYTES)throw new Exception("CAD file too large");
   boolean eof=n<buf.length;
   JSObject result=new JSObject();result.put("data",Base64.encodeToString(buf,0,n,Base64.NO_WRAP));result.put("bytes",n);result.put("eof",eof);
   if(eof){if(readBytes==0)throw new Exception("Empty CAD file");closeStream();}
   call.resolve(result);
  }catch(Exception e){closeStream();call.reject("Cannot read CAD data",e);}
 }
 @PluginMethod public void cancel(PluginCall call){closeStream();call.resolve();}
 @Override protected void handleOnDestroy(){closeStream();super.handleOnDestroy();}
}
