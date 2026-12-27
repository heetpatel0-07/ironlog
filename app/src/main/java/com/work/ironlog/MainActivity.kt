package com.work.ironlog

import android.app.Activity
import android.app.AlarmManager
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.ContentValues
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.os.SystemClock
import android.provider.MediaStore
import android.util.Base64
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.widget.Toast

class MainActivity : Activity() {
    companion object { var current: MainActivity? = null }
    private lateinit var web: WebView

    override fun onCreate(s: Bundle?) {
        super.onCreate(s)
        current = this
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

    override fun onRequestPermissionsResult(code: Int, permissions: Array<out String>, results: IntArray) {
        if (code == SleepSync.REQUEST) SleepSync.start(this, false)
    }

    override fun onDestroy() {
        stopService(Intent(this, WorkoutService::class.java))
        current = null
        super.onDestroy()
    }

    @Deprecated("Keeps the workout running on Back")
    override fun onBackPressed() {
        moveTaskToBack(true)
    }

    fun runJs(code: String) {
        web.post { web.evaluateJavascript(code, null) }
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
        fun saveImage(data: String, share: Boolean) {
            runOnUiThread {
                try {
                    val values = ContentValues().apply {
                        put(MediaStore.Images.Media.DISPLAY_NAME, "ironlog_${System.currentTimeMillis()}.png")
                        put(MediaStore.Images.Media.MIME_TYPE, "image/png")
                        put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/IronLog")
                    }
                    val uri = contentResolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values)!!
                    contentResolver.openOutputStream(uri)!!.use { it.write(Base64.decode(data, Base64.DEFAULT)) }
                    if (share) {
                        val send = Intent(Intent.ACTION_SEND).setType("image/png")
                            .putExtra(Intent.EXTRA_STREAM, uri)
                            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                        startActivity(Intent.createChooser(send, "Share workout"))
                    } else {
                        Toast.makeText(this@MainActivity, "Saved to Pictures/IronLog", Toast.LENGTH_SHORT).show()
                    }
                } catch (e: Exception) {
                    Toast.makeText(this@MainActivity, "Could not save image", Toast.LENGTH_SHORT).show()
                }
            }
        }

        @JavascriptInterface
        fun widget(name: String, png: String) {
            Widgets.save(this@MainActivity, name, png)
        }

        @JavascriptInterface
        fun syncSleep() {
            runOnUiThread { SleepSync.start(this@MainActivity, true) }
        }

        @JavascriptInterface
        fun cancelRest() {
            getSystemService(AlarmManager::class.java).cancel(restIntent())
            getSystemService(NotificationManager::class.java).cancel(1)
        }

        @JavascriptInterface
        fun showWorkout(json: String) {
            runOnUiThread {
                val service = WorkoutService.instance
                if (service != null) {
                    service.update(json)
                } else {
                    try {
                        startForegroundService(
                            Intent(this@MainActivity, WorkoutService::class.java).putExtra("state", json)
                        )
                    } catch (e: Exception) {
                    }
                }
            }
        }

        @JavascriptInterface
        fun hideWorkout() {
            runOnUiThread { stopService(Intent(this@MainActivity, WorkoutService::class.java)) }
        }
    }
}
