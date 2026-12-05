package vn.gis.cad;
import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.OutputStream;
@CapacitorPlugin(name="GisFileSave")
public class GisFileSave extends Plugin {
 @PluginMethod public void save(PluginCall call){
  String name=call.getString("name","drawing.pdf"),mime=call.getString("mime","application/octet-stream"),data=call.getString("data","");
  if(data.isEmpty()||data.length()>140000000||!name.matches("[^/\\\\]+")){call.reject("Invalid file");return;}
  Intent intent=new Intent(Intent.ACTION_CREATE_DOCUMENT);
  intent.addCategory(Intent.CATEGORY_OPENABLE);intent.setType(mime);intent.putExtra(Intent.EXTRA_TITLE,name);
  startActivityForResult(call,intent,"saveResult");
 }
 @ActivityCallback private void saveResult(PluginCall call,ActivityResult result){
  if(call==null)return;
  if(result.getResultCode()!=Activity.RESULT_OK||result.getData()==null){JSObject out=new JSObject();out.put("saved",false);call.resolve(out);return;}
  Uri uri=result.getData().getData();
  if(uri==null){call.reject("Missing destination");return;}
  try(OutputStream out=getContext().getContentResolver().openOutputStream(uri,"w")){
   if(out==null)throw new Exception("Missing output stream");
   out.write(Base64.decode(call.getString("data",""),Base64.DEFAULT));out.flush();
   JSObject response=new JSObject();response.put("saved",true);response.put("name",call.getString("name"));call.resolve(response);
  }catch(Exception e){call.reject("Could not save file",e);}
 }
}
