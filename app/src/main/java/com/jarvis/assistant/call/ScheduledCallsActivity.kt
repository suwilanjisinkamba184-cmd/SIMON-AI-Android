package com.jarvis.assistant.call

import android.app.DatePickerDialog
import android.app.TimePickerDialog
import android.app.AlarmManager
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.text.InputType
import android.view.ViewGroup
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import com.google.android.material.button.MaterialButton
import com.jarvis.assistant.R
import java.text.DateFormat
import java.util.Calendar
import java.util.Date

/** Create and cancel owner-approved reminders for outgoing calls. */
class ScheduledCallsActivity : AppCompatActivity() {
    private val store by lazy { CallScheduleStore(this) }
    private lateinit var number: EditText
    private lateinit var contact: EditText
    private lateinit var note: EditText
    private lateinit var whenLabel: TextView
    private var scheduledAt = System.currentTimeMillis() + 5 * 60_000L

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        title = "Scheduled calls"
        val content = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(20), dp(20), dp(20), dp(28))
            setBackgroundColor(getColor(R.color.bg))
        }
        setContentView(ScrollView(this).apply { addView(content) })
        content.addView(TextView(this).apply {
            text = "Schedule a call reminder"
            textSize = 22f
            setTextColor(getColor(R.color.text))
        })
        content.addView(TextView(this).apply {
            text = "SIMON will remind you and open the dialler when you tap the notification. It will not call anyone automatically."
            textSize = 13f
            setTextColor(getColor(R.color.text_dim))
            setPadding(0, dp(8), 0, dp(12))
        })
        contact = field("Contact name (optional)", InputType.TYPE_CLASS_TEXT)
        number = field("Phone number", InputType.TYPE_CLASS_PHONE)
        note = field("Conversation note (optional)", InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_MULTI_LINE)
        content.addView(contact, match())
        content.addView(number, match())
        content.addView(note, match())
        whenLabel = TextView(this).apply { setTextColor(getColor(R.color.text)); textSize = 14f }
        content.addView(whenLabel, match())
        content.addView(MaterialButton(this).apply {
            text = "Choose date and time"
            setOnClickListener { chooseDateTime() }
        }, match())
        content.addView(MaterialButton(this).apply {
            text = "Save reminder"
            setOnClickListener { saveReminder() }
        }, match())
        content.addView(TextView(this).apply {
            text = "Upcoming reminders"
            textSize = 18f
            setTextColor(getColor(R.color.text))
            setPadding(0, dp(24), 0, dp(8))
        })
        renderList(content)
        updateWhenLabel()
    }

    private fun field(hintText: String, type: Int) = EditText(this).apply {
        hint = hintText
        inputType = type
        setTextColor(getColor(R.color.text))
        setHintTextColor(getColor(R.color.text_dim))
        setPadding(dp(12), dp(10), dp(12), dp(10))
    }

    private fun chooseDateTime() {
        val current = Calendar.getInstance().apply { timeInMillis = scheduledAt }
        DatePickerDialog(this, { _, year, month, day ->
            val date = Calendar.getInstance().apply {
                timeInMillis = scheduledAt
                set(Calendar.YEAR, year); set(Calendar.MONTH, month); set(Calendar.DAY_OF_MONTH, day)
            }
            TimePickerDialog(this, { _, hour, minute ->
                date.set(Calendar.HOUR_OF_DAY, hour)
                date.set(Calendar.MINUTE, minute)
                date.set(Calendar.SECOND, 0)
                date.set(Calendar.MILLISECOND, 0)
                scheduledAt = date.timeInMillis
                updateWhenLabel()
            }, current.get(Calendar.HOUR_OF_DAY), current.get(Calendar.MINUTE), false).show()
        }, current.get(Calendar.YEAR), current.get(Calendar.MONTH), current.get(Calendar.DAY_OF_MONTH)).show()
    }

    private fun saveReminder() {
        val phone = number.text.toString().trim()
        if (phone.isBlank()) { number.error = "Enter a phone number"; return }
        if (scheduledAt <= System.currentTimeMillis()) { toast("Choose a future date and time."); return }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            val alarms = getSystemService(AlarmManager::class.java)
            if (!alarms.canScheduleExactAlarms()) {
                toast("Allow exact alarms for accurate call reminders, then tap Save reminder again.")
                runCatching {
                    startActivity(Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,
                        Uri.parse("package:$packageName")))
                }
                return
            }
        }
        runCatching {
            store.add(phone, contact.text.toString(), scheduledAt, note.text.toString())
        }.onSuccess {
            toast("Call reminder saved.")
            number.text.clear(); note.text.clear(); contact.text.clear()
            scheduledAt = System.currentTimeMillis() + 5 * 60_000L
            updateWhenLabel()
            recreate()
        }.onFailure { toast(it.message ?: "Could not save reminder.") }
    }

    private fun renderList(root: LinearLayout) {
        val items = store.all()
        if (items.isEmpty()) {
            root.addView(TextView(this).apply {
                text = "No upcoming call reminders."
                setTextColor(getColor(R.color.text_dim))
            })
            return
        }
        items.forEach { item ->
            val row = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(0, dp(8), 0, dp(8)) }
            val title = item.contactName.ifBlank { item.number }
            row.addView(TextView(this).apply {
                text = "$title\n${DateFormat.getDateTimeInstance().format(Date(item.atMillis))}\n${item.note}"
                setTextColor(getColor(R.color.text))
            })
            row.addView(MaterialButton(this).apply {
                text = "Cancel reminder"
                setOnClickListener { store.remove(item.id); recreate() }
            })
            root.addView(row, match())
        }
    }

    private fun updateWhenLabel() {
        whenLabel.text = "Reminder: ${DateFormat.getDateTimeInstance().format(Date(scheduledAt))}"
    }

    private fun toast(message: String) = Toast.makeText(this, message, Toast.LENGTH_LONG).show()
    private fun dp(value: Int) = (value * resources.displayMetrics.density).toInt()
    private fun match() = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
        topMargin = dp(8)
    }
}
