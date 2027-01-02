package com.unique.wisely;
import android.content.*;import android.net.Uri;import android.provider.DocumentsContract;import android.util.Base64;
import androidx.activity.result.ActivityResult;import com.getcapacitor.*;import com.getcapacitor.annotation.*;import java.io.OutputStream;
@CapacitorPlugin(name="BackupDir")
public class BackupDirPlugin extends Plugin{
 private SharedPreferences prefs(){return getContext().getSharedPreferences("backupdir",Context.MODE_PRIVATE);}
 @PluginMethod public void pick(PluginCall c){startActivityForResult(c,new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE),"picked");}
 @ActivityCallback private void picked(PluginCall c,ActivityResult r){
  if(c==null)return;Intent d=r.getData();if(d==null||d.getData()==null){c.reject("cancelled");return;}
  Uri u=d.getData();getContext().getContentResolver().takePersistableUriPermission(u,Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
  prefs().edit().putString("uri",u.toString()).apply();c.resolve(info());}
 private JSObject info(){String s=prefs().getString("uri",null);JSObject o=new JSObject();
  o.put("name",s==null?"":DocumentsContract.getTreeDocumentId(Uri.parse(s)).replace("primary:",""));return o;}
 @PluginMethod public void get(PluginCall c){c.resolve(info());}
 private java.util.Map<String,String> files(Uri tree){java.util.Map<String,String> m=new java.util.HashMap<>();
  try(android.database.Cursor x=getContext().getContentResolver().query(DocumentsContract.buildChildDocumentsUriUsingTree(tree,DocumentsContract.getTreeDocumentId(tree)),new String[]{"document_id","_display_name"},null,null,null)){
   while(x.moveToNext())if(x.getString(1).startsWith("Wisely-backup-"))m.put(x.getString(1),x.getString(0));}return m;}
 @PluginMethod public void list(PluginCall c){try{JSObject o=new JSObject();o.put("files",new JSArray(files(Uri.parse(prefs().getString("uri",null))).keySet()));c.resolve(o);}catch(Exception e){c.reject("list failed");}}
 @PluginMethod public void read(PluginCall c){try{Uri tree=Uri.parse(prefs().getString("uri",null));
  try(java.io.InputStream in=getContext().getContentResolver().openInputStream(DocumentsContract.buildDocumentUriUsingTree(tree,files(tree).get(c.getString("name"))))){
   java.io.ByteArrayOutputStream b=new java.io.ByteArrayOutputStream();byte[] k=new byte[8192];for(int n;(n=in.read(k))>0;)b.write(k,0,n);
   JSObject o=new JSObject();o.put("data",b.toString("UTF-8"));c.resolve(o);}}catch(Exception e){c.reject("read failed");}}
 @PluginMethod public void write(PluginCall c){
  try{Uri tree=Uri.parse(prefs().getString("uri",null));ContentResolver cr=getContext().getContentResolver();
   Uri dir=DocumentsContract.buildDocumentUriUsingTree(tree,DocumentsContract.getTreeDocumentId(tree));
   Uri f=DocumentsContract.createDocument(cr,dir,"application/json",c.getString("name"));
   try(OutputStream os=cr.openOutputStream(f,"w")){os.write(c.getString("data").getBytes("UTF-8"));}
   c.resolve();
  }catch(Exception e){c.reject("write failed: "+e.getMessage());}}
}
