package com.work.ironlog

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.BitmapFactory
import android.util.Base64
import android.view.View
import android.widget.RemoteViews
import java.io.File

/** The app draws each widget as a picture; these classes only store and show it. */
object Widgets {
    private val types = mapOf(
        "muscle" to MuscleWidget::class.java, "week" to WeekWidget::class.java,
        "calendar" to CalendarWidget::class.java, "sleep" to SleepWidget::class.java,
        "stats" to StatsWidget::class.java, "rank" to RankWidget::class.java,
        "resting" to RestingWidget::class.java, "ready" to ReadyWidget::class.java)

    fun save(context: Context, name: String, png: String) {
        val type = types[name] ?: return
        File(context.filesDir, "widget_$name.png").writeBytes(Base64.decode(png, Base64.DEFAULT))
        val manager = AppWidgetManager.getInstance(context)
        for (id in manager.getAppWidgetIds(ComponentName(context, type))) show(context, manager, id, name)
    }

    fun show(context: Context, manager: AppWidgetManager, id: Int, name: String) {
        val views = RemoteViews(context.packageName, R.layout.widget)
        val picture = BitmapFactory.decodeFile(File(context.filesDir, "widget_$name.png").path)
        if (picture != null) {
            views.setImageViewBitmap(R.id.img, picture)
            views.setViewVisibility(R.id.msg, View.GONE)
        }
        val open = PendingIntent.getActivity(context, 0, Intent(context, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE)
        views.setOnClickPendingIntent(R.id.root, open)
        manager.updateAppWidget(id, views)
    }
}

open class IronWidget(private val key: String) : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        for (id in ids) Widgets.show(context, manager, id, key)
    }
}

class MuscleWidget : IronWidget("muscle")
class WeekWidget : IronWidget("week")
class CalendarWidget : IronWidget("calendar")
class SleepWidget : IronWidget("sleep")
class StatsWidget : IronWidget("stats")
class RankWidget : IronWidget("rank")
class RestingWidget : IronWidget("resting")
class ReadyWidget : IronWidget("ready")
