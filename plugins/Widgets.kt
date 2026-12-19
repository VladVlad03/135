package app.planner135.mobile

import android.app.PendingIntent
import android.appwidget.*
import android.content.*
import android.graphics.*
import android.net.Uri
import android.widget.RemoteViews
import android.view.View
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.*
import com.facebook.react.uimanager.ViewManager
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.*

class PlannerPackage : ReactPackage {
 override fun createNativeModules(context: ReactApplicationContext): List<NativeModule> = listOf(PlannerWidgets(context))
 override fun createViewManagers(context: ReactApplicationContext): List<ViewManager<*, *>> = emptyList()
}
class PlannerWidgets(private val ctx: ReactApplicationContext) : ReactContextBaseJavaModule(ctx) {
 override fun getName() = "PlannerWidgets"
 @ReactMethod fun update(json: String) {
   ctx.getSharedPreferences("widget",Context.MODE_PRIVATE).edit().putString("plan",json).apply()
   val manager = AppWidgetManager.getInstance(ctx)
   listOf(SmallWidget(), MediumWidget(), LargeWidget(), HeatWidget()).forEach {
     it.onUpdate(ctx,manager,manager.getAppWidgetIds(ComponentName(ctx,it.javaClass)))
   }
 }
}
class SmallWidget: PlanWidget(0)
class MediumWidget: PlanWidget(1)
class LargeWidget: PlanWidget(2)
class HeatWidget: PlanWidget(3)
open class PlanWidget(private val mode:Int): AppWidgetProvider() {
 override fun onUpdate(ctx:Context,mgr:AppWidgetManager,ids:IntArray) {
   if(ids.isEmpty())return
   val data=JSONObject(ctx.getSharedPreferences("widget",Context.MODE_PRIVATE).getString("plan","{}") ?: "{}")
   val live=data.optString("date")==SimpleDateFormat("yyyy-MM-dd",Locale.US).format(Date())
   val tasks=if(live)data.optJSONArray("tasks") else null
   val n=tasks?.length() ?: 0
   val finished=(0 until n).count{tasks!!.getJSONObject(it).getBoolean("done")}
   val p=if(live)data.optInt("progress") else 0
   val remote=RemoteViews(ctx.packageName,R.layout.plan)
   fun link(url:String):PendingIntent {
      val intent=Intent(Intent.ACTION_VIEW,Uri.parse(url),ctx,MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
      return PendingIntent.getActivity(ctx,url.hashCode(),intent,PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
   }
   remote.setOnClickPendingIntent(R.id.plan,link("planner135:///"))
   val rows=intArrayOf(R.id.line0,R.id.line1,R.id.line2,R.id.line3,R.id.line4,R.id.line5)
   rows.forEach {remote.setViewVisibility(it,View.GONE)}
   fun row(k:Int,text:String){remote.setViewVisibility(rows[k],View.VISIBLE);remote.setTextViewText(rows[k],text)}
   row(0,when{
     !live -> "135 · Открыть план"
     mode==2 -> data.optString("goal")+" · "+data.optInt("week")+"%"
     mode==3 -> "135 · 12 недель"
     else -> "135   "+finished+" из "+n
   })
   if(mode==1 || mode==2)for(j in 0 until minOf(n,5)){
      val t=tasks!!.getJSONObject(j)
      val checked=t.getBoolean("done")
      row(j+1,(if(checked)"✓  " else "○  ")+t.getString("title"))
      if(!checked)remote.setOnClickPendingIntent(rows[j+1],link("planner135:///complete?id="+t.getString("id")))
   }
   val bitmap=Bitmap.createBitmap(if(mode==0)260 else 600,when(mode){0->260;1->32;else->324},Bitmap.Config.ARGB_8888)
   val canvas=Canvas(bitmap)
   val pen=Paint(Paint.ANTI_ALIAS_FLAG)
   val green=Color.rgb(57,211,83)
   if(mode<2){
      pen.style=Paint.Style.STROKE;pen.strokeWidth=20f;pen.strokeCap=Paint.Cap.ROUND
      for(pass in 0..1){
         pen.color=if(pass==0)Color.rgb(48,54,61) else green
         val value=if(pass==0)100 else p
         if(mode==0)canvas.drawArc(RectF(14f,14f,246f,246f),-90f,value*3.6f,false,pen)
         else if(value>0)canvas.drawLine(12f,16f,12+value*5.76f,16f,pen)
      }
      if(mode==0){
         pen.style=Paint.Style.FILL;pen.textSize=62f;pen.textAlign=Paint.Align.CENTER;pen.color=Color.WHITE
         canvas.drawText(if(n==0)"—" else "$p%",130f,151f,pen)
      }
   }else{
      val palette=listOf("#21262D","#383A40","#0E4429","#006D32","#26A641","#39D353","#7CFF9B")
      for(j in 0 until 84){
         val v=data.optJSONArray("heat")?.optInt(j,-1) ?: -1
         pen.color=Color.parseColor(palette[when{v<0->0;v==0->1;v<=25->2;v<=50->3;v<=75->4;v<100->5;else->6}])
         val x=(j/7)*50f;val y=(j%7)*46f
         canvas.drawRoundRect(x,y,x+40,y+40,7f,7f,pen)
      }
   }
   remote.setImageViewBitmap(R.id.graph,bitmap)
   mgr.updateAppWidget(ids,remote)
 }
}
