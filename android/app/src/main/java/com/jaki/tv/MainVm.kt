package com.jaki.tv

import android.app.Application
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

const val ALL = "Semua"

class MainVm(app: Application) : AndroidViewModel(app) {
    private val prefs = app.getSharedPreferences("tv", 0)

    var channels by mutableStateOf<List<Channel>>(emptyList()); private set
    var loading by mutableStateOf(true); private set
    var error by mutableStateOf<String?>(null); private set
    var group by mutableStateOf(ALL)
    var current by mutableStateOf<Channel?>(null); private set
    var panel by mutableStateOf(true)
    var playError by mutableStateOf<String?>(null)

    val groups: List<String> get() = listOf(ALL) + channels.map { it.group }.distinct()
    val shown: List<Channel> get() = if (group == ALL) channels else channels.filter { it.group == group }

    fun load() {
        loading = true; error = null
        viewModelScope.launch {
            runCatching { withContext(Dispatchers.IO) { Api.fetchChannels() } }
                .onSuccess { list ->
                    channels = list
                    val last = prefs.getInt("last", -1)
                    list.firstOrNull { it.id == last }?.let { current = it; panel = false }
                }
                .onFailure { error = "Gagal memuat channel: ${it.message}" }
            loading = false
        }
    }

    fun play(c: Channel) {
        current = c; panel = false; playError = null
        prefs.edit().putInt("last", c.id).apply()
    }

    fun step(d: Int) {
        val list = shown
        if (list.isEmpty()) return
        val i = list.indexOfFirst { it.id == current?.id }
        play(list[(i + d + list.size) % list.size])
    }
}
