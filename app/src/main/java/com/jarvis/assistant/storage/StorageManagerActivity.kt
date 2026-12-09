package com.jarvis.assistant.storage

import android.Manifest
import android.app.RecoverableSecurityException
import android.content.ContentUris
import android.content.Intent
import android.content.IntentSender
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.os.StatFs
import android.provider.MediaStore
import android.text.format.Formatter
import android.view.Gravity
import android.view.ViewGroup
import android.widget.Button
import android.widget.CheckBox
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import androidx.activity.result.IntentSenderRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import java.util.Locale
import java.io.File

/**
 * Owner-controlled review of audio/video media on the device.
 *
 * SIMON never deletes media automatically. On Android 11+ the system confirmation sheet
 * authorises selected deletions; on Android 10 the platform's recoverable permission flow is used.
 */
class StorageManagerActivity : AppCompatActivity() {
    private data class MediaItem(
        val uri: Uri,
        val name: String,
        val bytes: Long,
        val modifiedSeconds: Long,
        val isVideo: Boolean,
    )

    private lateinit var content: LinearLayout
    private val checks = linkedMapOf<Uri, CheckBox>()
    private var items: List<MediaItem> = emptyList()
    private val pendingAndroid10Deletes = ArrayDeque<Uri>()

    private val permissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) { result ->
        if (result.values.any { it }) renderInventory() else showPermissionMessage()
    }

    private val deleteLauncher = registerForActivityResult(
        ActivityResultContracts.StartIntentSenderForResult()
    ) { result ->
        if (result.resultCode == RESULT_OK) {
            if (Build.VERSION.SDK_INT == 29 && pendingAndroid10Deletes.isNotEmpty()) {
                deleteNextAndroid10()
                return@registerForActivityResult
            }
            Toast.makeText(this, "Selected items deleted.", Toast.LENGTH_SHORT).show()
        } else {
            pendingAndroid10Deletes.clear()
            Toast.makeText(this, "No files were deleted.", Toast.LENGTH_SHORT).show()
        }
        renderInventory()
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        title = "SIMON Storage Manager"
        val scroll = ScrollView(this)
        content = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(20), dp(18), dp(20), dp(28))
        }
        scroll.addView(content)
        setContentView(scroll)
        renderInventory()
    }

    override fun onResume() {
        super.onResume()
        if (::content.isInitialized) renderInventory()
    }

    private fun requiredPermissions(): Array<String> = when {
        Build.VERSION.SDK_INT >= 33 -> arrayOf(
            Manifest.permission.READ_MEDIA_AUDIO,
            Manifest.permission.READ_MEDIA_VIDEO,
        )
        else -> arrayOf(Manifest.permission.READ_EXTERNAL_STORAGE)
    }

    private fun hasAudioPermission(): Boolean {
        val permission = if (Build.VERSION.SDK_INT >= 33) Manifest.permission.READ_MEDIA_AUDIO else Manifest.permission.READ_EXTERNAL_STORAGE
        return ContextCompat.checkSelfPermission(this, permission) == PackageManager.PERMISSION_GRANTED
    }

    private fun hasVideoPermission(): Boolean {
        val permission = if (Build.VERSION.SDK_INT >= 33) Manifest.permission.READ_MEDIA_VIDEO else Manifest.permission.READ_EXTERNAL_STORAGE
        return ContextCompat.checkSelfPermission(this, permission) == PackageManager.PERMISSION_GRANTED
    }

    private fun hasMediaPermission(): Boolean = hasAudioPermission() || hasVideoPermission()

    private fun renderInventory() {
        content.removeAllViews()
        checks.clear()
        addText("Storage overview", 22f, true)
        val data = StatFs(Environment.getDataDirectory().absolutePath)
        val total = data.totalBytes
        val free = data.availableBytes
        val used = (total - free).coerceAtLeast(0L)
        addText("Internal storage used: ${Formatter.formatFileSize(this, used)} of ${Formatter.formatFileSize(this, total)}")
        addText("Available: ${Formatter.formatFileSize(this, free)}")
        val privateDataLabel = addText("SIMON private app data: calculating…", 16f, true)
        val cacheLabel = addText("Temporary cache: calculating…")
        addText("Downloaded offline AI and voice models, encrypted speaker profiles and saved assistant data are kept in SIMON's private internal storage.")
        Thread({
            val privateDataBytes = directorySize(filesDir)
            val cacheBytes = directorySize(cacheDir)
            runOnUiThread {
                if (!isFinishing && !isDestroyed) {
                    privateDataLabel.text = "SIMON private app data: ${Formatter.formatFileSize(this, privateDataBytes)}"
                    cacheLabel.text = "Temporary cache: ${Formatter.formatFileSize(this, cacheBytes)}"
                }
            }
        }, "simon-storage-scan").apply { isDaemon = true; start() }
        if (total > 0 && free.toDouble() / total.toDouble() < 0.10) {
            addText("Storage is running low. Review the recordings below before removing anything.", 14f, true)
        } else {
            addText("Review large recordings and choose what you want SIMON to remove.")
        }
        addButton("Refresh storage") { renderInventory() }
        addButton("Review SIMON saved information") {
            startActivity(Intent(this, com.jarvis.assistant.memory.MemoryActivity::class.java))
        }

        if (!hasMediaPermission()) {
            addText("SIMON needs permission to list audio and video files. It will not delete anything without your confirmation.")
            addButton("Allow media access") { permissionLauncher.launch(requiredPermissions()) }
            return
        }

        items = queryMedia()
        addText("Recordings and media (${items.size})", 18f, true)
        if (items.isEmpty()) {
            addText("No accessible audio or video files were found.")
            return
        }
        items.forEach { item ->
            val type = if (item.isVideo) "VIDEO" else "AUDIO"
            val date = if (item.modifiedSeconds > 0) {
                android.text.format.DateFormat.format("yyyy-MM-dd", item.modifiedSeconds * 1000L).toString()
            } else "Date unknown"
            val check = CheckBox(this).apply {
                text = "${item.name}\n$type · ${Formatter.formatFileSize(this@StorageManagerActivity, item.bytes)} · $date"
                isChecked = false
                setPadding(0, dp(8), 0, dp(8))
            }
            checks[item.uri] = check
            val row = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
            }
            row.addView(check, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
            row.addView(Button(this).apply {
                text = "Preview"
                setOnClickListener { preview(item) }
            })
            content.addView(row)
        }
        addButton("Delete selected items") { requestDeleteSelected() }
        addText("Deletion is always owner-approved. Android may show an additional system confirmation.")
    }

    private fun preview(item: MediaItem) {
        val type = if (item.isVideo) "video/*" else "audio/*"
        val intent = Intent(Intent.ACTION_VIEW).setDataAndType(item.uri, type)
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        runCatching { startActivity(intent) }.onFailure {
            Toast.makeText(this, "No compatible player is installed for this file.", Toast.LENGTH_LONG).show()
        }
    }

    private fun queryMedia(): List<MediaItem> {
        val found = mutableListOf<MediaItem>()
        if (hasAudioPermission()) queryCollection(MediaStore.Audio.Media.EXTERNAL_CONTENT_URI, false, found)
        if (hasVideoPermission()) queryCollection(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, true, found)
        return found.sortedByDescending { it.bytes }.take(200)
    }

    private fun queryCollection(collection: Uri, video: Boolean, out: MutableList<MediaItem>) {
        val projection = arrayOf(
            MediaStore.MediaColumns._ID,
            MediaStore.MediaColumns.DISPLAY_NAME,
            MediaStore.MediaColumns.SIZE,
            MediaStore.MediaColumns.DATE_MODIFIED,
        )
        val selection = if (Build.VERSION.SDK_INT >= 29) "${MediaStore.MediaColumns.IS_PENDING} = 0" else null
        runCatching {
            contentResolver.query(collection, projection, selection, null, "${MediaStore.MediaColumns.SIZE} DESC")?.use { cursor ->
                val idCol = cursor.getColumnIndexOrThrow(MediaStore.MediaColumns._ID)
                val nameCol = cursor.getColumnIndexOrThrow(MediaStore.MediaColumns.DISPLAY_NAME)
                val sizeCol = cursor.getColumnIndexOrThrow(MediaStore.MediaColumns.SIZE)
                val dateCol = cursor.getColumnIndexOrThrow(MediaStore.MediaColumns.DATE_MODIFIED)
                while (cursor.moveToNext()) {
                    val id = cursor.getLong(idCol)
                    out += MediaItem(
                        ContentUris.withAppendedId(collection, id),
                        cursor.getString(nameCol) ?: if (video) "Video recording" else "Audio recording",
                        cursor.getLong(sizeCol).coerceAtLeast(0L),
                        cursor.getLong(dateCol),
                        video,
                    )
                }
            }
        }.onFailure {
            android.util.Log.w("SimonStorage", "Could not list media collection", it)
        }
    }

    private fun requestDeleteSelected() {
        val selected = checks.filterValues { it.isChecked }.keys.toList()
        if (selected.isEmpty()) {
            Toast.makeText(this, "Select at least one item to review for deletion.", Toast.LENGTH_SHORT).show()
            return
        }
        if (Build.VERSION.SDK_INT >= 30) {
            val request = MediaStore.createDeleteRequest(contentResolver, selected)
            deleteLauncher.launch(IntentSenderRequest.Builder(request.intentSender).build())
        } else {
            pendingAndroid10Deletes.clear()
            pendingAndroid10Deletes.addAll(selected)
            deleteNextAndroid10()
        }
    }

    @Suppress("DEPRECATION")
    private fun deleteNextAndroid10() {
        while (pendingAndroid10Deletes.isNotEmpty()) {
            val uri = pendingAndroid10Deletes.removeFirst()
            try {
                contentResolver.delete(uri, null, null)
            } catch (security: RecoverableSecurityException) {
                pendingAndroid10Deletes.addFirst(uri)
                val request = IntentSenderRequest.Builder(security.userAction.actionIntent.intentSender).build()
                deleteLauncher.launch(request)
                return
            } catch (security: SecurityException) {
                pendingAndroid10Deletes.clear()
                Toast.makeText(this, "Android did not grant permission to delete this item.", Toast.LENGTH_LONG).show()
                renderInventory()
                return
            }
        }
        Toast.makeText(this, "Selected items deleted.", Toast.LENGTH_SHORT).show()
        renderInventory()
    }

    private fun showPermissionMessage() {
        Toast.makeText(this, "Media access was not granted. SIMON has not changed any files.", Toast.LENGTH_LONG).show()
        renderInventory()
    }

    private fun addText(value: String, size: Float = 14f, bold: Boolean = false): TextView {
        val label = TextView(this).apply {
            text = value
            textSize = size
            if (bold) setTypeface(typeface, android.graphics.Typeface.BOLD)
            setTextColor(android.graphics.Color.WHITE)
            setPadding(0, dp(8), 0, dp(8))
        }
        content.addView(label)
        return label
    }

    private fun addButton(label: String, action: () -> Unit) {
        content.addView(Button(this).apply {
            text = label
            setOnClickListener { action() }
        }, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
            topMargin = dp(8)
        })
    }

    private fun directorySize(directory: File): Long =
        directory.walkTopDown().filter { it.isFile }.sumOf { file -> file.length().coerceAtLeast(0L) }

    private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()
}
