package com.work.ironlog

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.graphics.BitmapFactory
import android.graphics.drawable.Icon
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import org.json.JSONObject

class WorkoutService : Service() {
    companion object { var instance: WorkoutService? = null }

    private var state: JSONObject? = null
    private val handler = Handler(Looper.getMainLooper())
    private val ticker = object : Runnable {
        override fun run() {
            getSystemService(NotificationManager::class.java).notify(2, build())
            if (secondsLeft() > 0) handler.postDelayed(this, 1000)
        }
    }

    override fun onCreate() {
        super.onCreate()
        instance = this
        getSystemService(NotificationManager::class.java).createNotificationChannel(
            NotificationChannel("workout", "Current workout", NotificationManager.IMPORTANCE_LOW)
        )
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        intent?.action?.let { MainActivity.current?.runJs("noteAction('$it')") }
        intent?.getStringExtra("state")?.let { state = JSONObject(it) }
        if (state == null) {
            stopSelf()
            return START_NOT_STICKY
        }
        startForeground(2, build())
        handler.removeCallbacks(ticker)
        handler.post(ticker)
        return START_NOT_STICKY
    }

    fun update(json: String) {
        state = JSONObject(json)
        handler.removeCallbacks(ticker)
        handler.post(ticker)
    }

    private fun secondsLeft(): Int {
        val end = state?.optLong("end") ?: 0L
        return ((end - System.currentTimeMillis() + 999) / 1000).coerceAtLeast(0).toInt()
    }

    private fun button(label: String, name: String, code: Int): Notification.Action {
        val intent = Intent(this, WorkoutService::class.java).setAction(name)
        val pending = PendingIntent.getService(this, code, intent, PendingIntent.FLAG_IMMUTABLE)
        return Notification.Action.Builder(null as Icon?, label, pending).build()
    }

    private fun build(): Notification {
        val s = state!!
        val left = secondsLeft()
        val open = PendingIntent.getActivity(
            this, 0, Intent(this, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE
        )
        val builder = Notification.Builder(this, "workout")
            .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
            .setContentTitle(s.getString("title"))
            .setContentText(s.getString("text"))
            .setContentIntent(open)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setVisibility(Notification.VISIBILITY_PUBLIC)
        val image = s.optString("img")
        if (image.isNotEmpty()) {
            try {
                assets.open("ex/$image").use { stream ->
                    BitmapFactory.decodeStream(stream)?.let { builder.setLargeIcon(it) }
                }
            } catch (e: Exception) {
            }
        }
        if (left > 0) {
            builder.setSubText("Rest %d:%02d".format(left / 60, left % 60))
            builder.setProgress(s.optInt("total", left), left, false)
            builder.addAction(button("Skip", "skip", 1))
            builder.addAction(button("-15s", "minus", 2))
            builder.addAction(button("+15s", "plus", 3))
        } else if (s.optBoolean("open")) {
            builder.addAction(button("Complete set", "done", 4))
        }
        return builder.build()
    }

    override fun onTaskRemoved(rootIntent: Intent?) {
        stopSelf()
    }

    override fun onDestroy() {
        handler.removeCallbacks(ticker)
        instance = null
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null
}
