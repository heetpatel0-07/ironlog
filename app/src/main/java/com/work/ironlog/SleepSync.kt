package com.work.ironlog

import android.app.Activity
import android.content.pm.PackageManager
import android.health.connect.HealthConnectException
import android.health.connect.HealthConnectManager
import android.health.connect.ReadRecordsRequestUsingFilters
import android.health.connect.ReadRecordsResponse
import android.health.connect.TimeInstantRangeFilter
import android.health.connect.datatypes.SleepSessionRecord
import android.os.Build
import android.os.Bundle
import android.os.OutcomeReceiver
import android.widget.TextView
import org.json.JSONArray
import org.json.JSONObject
import java.time.Duration
import java.time.Instant

/** Reads the last 30 days of sleep from Health Connect (built into Android 14+). Read only. */
object SleepSync {
    const val REQUEST = 2
    private const val PERMISSION = "android.permission.health.READ_SLEEP"

    fun start(activity: MainActivity, mayAsk: Boolean) {
        if (Build.VERSION.SDK_INT < 34) return fail(activity, "Automatic import needs Android 14 or newer. You can still log sleep by hand.")
        if (activity.checkSelfPermission(PERMISSION) != PackageManager.PERMISSION_GRANTED) {
            if (mayAsk) activity.requestPermissions(arrayOf(PERMISSION), REQUEST)
            else fail(activity, "Sleep permission is off. Allow it in Settings > Health Connect > App permissions > IronLog.")
            return
        }
        try {
            val now = Instant.now()
            val request = ReadRecordsRequestUsingFilters.Builder(SleepSessionRecord::class.java)
                .setTimeRangeFilter(TimeInstantRangeFilter.Builder().setStartTime(now.minus(Duration.ofDays(30))).setEndTime(now).build())
                .setPageSize(1000)
                .build()
            activity.getSystemService(HealthConnectManager::class.java).readRecords(
                request, activity.mainExecutor,
                object : OutcomeReceiver<ReadRecordsResponse<SleepSessionRecord>, HealthConnectException> {
                    override fun onResult(result: ReadRecordsResponse<SleepSessionRecord>) {
                        val list = JSONArray()
                        for (r in result.records) {
                            val stages = JSONArray()
                            for (s in r.stages) stages.put(JSONArray().put(s.type).put(s.endTime.toEpochMilli() - s.startTime.toEpochMilli()))
                            list.put(JSONObject()
                                .put("a", r.startTime.toEpochMilli())
                                .put("b", r.endTime.toEpochMilli())
                                .put("src", r.metadata.dataOrigin.packageName)
                                .put("stages", stages))
                        }
                        send(activity, JSONObject().put("from", now.minus(Duration.ofDays(30)).toEpochMilli()).put("list", list))
                    }

                    override fun onError(error: HealthConnectException) = fail(activity, "Health Connect could not read sleep (code ${error.errorCode}).")
                })
        } catch (e: Exception) {
            fail(activity, "Health Connect is not available on this phone.")
        }
    }

    private fun fail(activity: MainActivity, message: String) = send(activity, JSONObject().put("error", message))

    private fun send(activity: MainActivity, data: JSONObject) = activity.runJs("window.onSleep && onSleep($data)")
}

/** Android opens this when the user asks why IronLog wants health data. */
class PrivacyActivity : Activity() {
    override fun onCreate(s: Bundle?) {
        super.onCreate(s)
        setContentView(TextView(this).apply {
            textSize = 18f
            setPadding(48, 120, 48, 48)
            text = "IronLog reads your sleep sessions to show sleep history and readiness. " +
                "The data is stored in the app on this phone and is included in backups you make. " +
                "IronLog does not write to Health Connect or upload your sleep data."
        })
    }
}
