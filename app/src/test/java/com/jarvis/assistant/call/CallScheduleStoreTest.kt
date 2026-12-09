package com.jarvis.assistant.call

import android.content.Context
import androidx.test.core.app.ApplicationProvider
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

@RunWith(RobolectricTestRunner::class)
class CallScheduleStoreTest {
    private lateinit var context: Context
    private lateinit var store: CallScheduleStore

    @Before
    fun setUp() {
        context = ApplicationProvider.getApplicationContext()
        context.getSharedPreferences("simon_call_schedule", Context.MODE_PRIVATE).edit().clear().commit()
        store = CallScheduleStore(context)
    }

    @Test
    fun savesAndCancelsScheduledCall() {
        val scheduled = store.add(
            number = "+260971000000",
            contactName = "Test contact",
            atMillis = System.currentTimeMillis() + 60_000L,
            note = "Discuss appointment"
        )

        assertEquals(1, store.all().size)
        assertEquals(scheduled.id, store.all().single().id)
        assertEquals("Discuss appointment", store.all().single().note)

        store.remove(scheduled.id)
        assertTrue(store.all().isEmpty())
    }

    @Test
    fun retryDeliveryPersistsTheNewReminderTime() {
        val scheduled = store.add(
            number = "+260971000000",
            contactName = "Test contact",
            atMillis = System.currentTimeMillis() + 60_000L,
            note = ""
        )
        val beforeRetry = System.currentTimeMillis()

        store.retryDelivery(scheduled, delayMillis = 120_000L)

        val retried = store.all().single()
        assertTrue(retried.atMillis >= beforeRetry + 120_000L)
        assertTrue(retried.atMillis > scheduled.atMillis)
    }

    @Test
    fun rebootRecoveryKeepsOverdueReminderAndMovesItIntoFuture() {
        val expiredAt = System.currentTimeMillis() - 60_000L
        context.getSharedPreferences("simon_call_schedule", Context.MODE_PRIVATE).edit()
            .putString(
                "items",
                """[{"id":"missed","number":"+260971000000","contactName":"Test contact","atMillis":$expiredAt,"note":""}]"""
            )
            .commit()

        store.rescheduleAll()

        val recovered = store.all().single()
        assertEquals("missed", recovered.id)
        assertTrue(recovered.atMillis > System.currentTimeMillis())
    }

    @Test(expected = IllegalArgumentException::class)
    fun rejectsPastCallTime() {
        store.add("+260971000000", "Test contact", System.currentTimeMillis() - 1_000L, "")
    }

    @Test(expected = IllegalArgumentException::class)
    fun rejectsBlankPhoneNumber() {
        store.add(" ", "Test contact", System.currentTimeMillis() + 60_000L, "")
    }
}
