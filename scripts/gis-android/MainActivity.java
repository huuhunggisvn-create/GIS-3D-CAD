package vn.gis.cad;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;
public class MainActivity extends BridgeActivity {
 @Override public void onCreate(Bundle savedInstanceState){
  registerPlugin(GisFileSave.class);
  super.onCreate(savedInstanceState);
 }
}
