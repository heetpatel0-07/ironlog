package com.work.ironlog

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.net.Uri

class RestReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val manager = context.getSystemService(NotificationManager::class.java)
        val channel = NotificationChannel("rest2", "Rest timer chime", NotificationManager.IMPORTANCE_HIGH)
        channel.enableVibration(true)
        channel.setSound(
            Uri.parse("android.resource://" + context.packageName + "/" + R.raw.rest_over),
            AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).build()
        )
        manager.createNotificationChannel(channel)
        val open = PendingIntent.getActivity(
            context, 0, Intent(context, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE
        )
        manager.notify(1, Notification.Builder(context, "rest2")
            .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
            .setContentTitle("Rest over")
            .setContentText("Start your next set")
            .setContentIntent(open)
            .setAutoCancel(true)
            .setTimeoutAfter(8000)
            .build())
    }
}
