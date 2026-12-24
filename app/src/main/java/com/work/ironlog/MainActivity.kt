package com.work.ironlog

import android.app.Activity
import android.app.AlarmManager
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.os.SystemClock
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebView

class MainActivity : Activity() {
    private lateinit var web: WebView

    override fun onCreate(s: Bundle?) {
        super.onCreate(s)
        web = WebView(this)
        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true
        web.webChromeClient = WebChromeClient()
        web.addJavascriptInterface(Bridge(), "Android")
        web.loadUrl("file:///android_asset/index.html")
        setContentView(web)
        if (Build.VERSION.SDK_INT >= 33) {
            requestPermissions(arrayOf(android.Manifest.permission.POST_NOTIFICATIONS), 1)
        }
    }

    private fun restIntent(): PendingIntent = PendingIntent.getBroadcast(
        this, 1, Intent(this, RestReceiver::class.java),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    inner class Bridge {
        @JavascriptInterface
        fun startRest(seconds: Int) {
            val alarms = getSystemService(AlarmManager::class.java)
            val at = SystemClock.elapsedRealtime() + seconds * 1000L
            getSystemService(NotificationManager::class.java).cancel(1)
            if (Build.VERSION.SDK_INT < 31 || alarms.canScheduleExactAlarms()) {
                alarms.setExactAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, at, restIntent())
            } else {
                alarms.setAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, at, restIntent())
            }
        }

        @JavascriptInterface
        fun cancelRest() {
            getSystemService(AlarmManager::class.java).cancel(restIntent())
            getSystemService(NotificationManager::class.java).cancel(1)
        }
    }
}
