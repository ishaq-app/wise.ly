// Patches the generated android/ project (run after `cap sync`)
const fs=require('fs'),R='android/app/src/main/res/';
const edit=(f,a,b)=>{const s=fs.readFileSync(f,'utf8');if(!s.match(a))throw Error('Pattern missing in '+f);fs.writeFileSync(f,s.replace(a,b))};
fs.cpSync('android-icons',R,{recursive:true,filter:p=>!p.endsWith('shortcuts.xml')});
for(const d of fs.readdirSync(R))if(/^drawable-(port|land)/.test(d))fs.rmSync(R+d,{recursive:true});
let x=fs.readFileSync('android-icons/xml/shortcuts.xml','utf8'),str='',i=0;
x=x.replace(/(shortcut(?:Short|Long)Label)="([^"]*)"/g,(_,k,v)=>{const n='sc_'+i++;str+=`<string name="${n}">${v.replace(/'/g,"\\'")}</string>\n`;return `${k}="@string/${n}"`});
fs.mkdirSync(R+'xml',{recursive:true});fs.writeFileSync(R+'xml/shortcuts.xml',x);
edit(R+'values/strings.xml','</resources>',str+'</resources>');
edit('android/app/src/main/AndroidManifest.xml','</activity>','<meta-data android:name="android.app.shortcuts" android:resource="@xml/shortcuts"/>\n</activity>');
fs.writeFileSync(R+'drawable/ic_stat_wisely.xml','<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="24dp" android:height="24dp" android:viewportWidth="24" android:viewportHeight="24"><path android:fillColor="#FFFFFF" android:pathData="M9,16.2L4.8,12l-1.4,1.4L9,19 21,7l-1.4,-1.4z"/></vector>');
const g='android/app/build.gradle',n=process.env.GITHUB_RUN_NUMBER||1;
edit(g,/versionCode \d+/,'versionCode '+(1000+ +n));
edit(g,/versionName "[^"]*"/,`versionName "${require('../package.json').version}"`);
const J='android/app/src/main/java/com/unique/wisely/';
fs.copyFileSync('native/BackupDirPlugin.java',J+'BackupDirPlugin.java');
fs.writeFileSync(J+'MainActivity.java',`package com.unique.wisely;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;
public class MainActivity extends BridgeActivity {
  @Override public void onCreate(Bundle b) { registerPlugin(BackupDirPlugin.class); super.onCreate(b); }
}
`);
