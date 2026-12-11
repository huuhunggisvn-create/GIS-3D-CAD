package vn.gis.cad;
import android.os.Bundle;
import android.content.Intent;
import com.getcapacitor.BridgeActivity;
import java.util.ArrayDeque;
public class MainActivity extends BridgeActivity {
 private final ArrayDeque<Intent> cadQueue=new ArrayDeque<>();
 @Override public void onCreate(Bundle savedInstanceState){
  registerPlugin(GisFileSave.class);
  registerPlugin(GisCadOpen.class);
  super.onCreate(savedInstanceState);
 }
 // BridgeActivity calls onNewIntent(getIntent()) at cold start too.
 @Override protected void onNewIntent(Intent intent){
  if(intent!=null&&(Intent.ACTION_VIEW.equals(intent.getAction())||Intent.ACTION_SEND.equals(intent.getAction()))){
   synchronized(cadQueue){if(cadQueue.size()<8)cadQueue.addLast(new Intent(intent));}
  }
  super.onNewIntent(intent);
 }
 Intent takeCadIntent(){synchronized(cadQueue){return cadQueue.pollFirst();}}
}
