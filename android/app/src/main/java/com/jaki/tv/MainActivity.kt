package com.jaki.tv

import android.os.Bundle
import android.view.KeyEvent
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.viewModels
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.media3.common.MediaItem
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.ui.PlayerView
import coil.compose.AsyncImage
import kotlinx.coroutines.delay

private val Bg = Color(0xFF1A1325)
private val PanelBg = Color(0xFF241A34)
private val Raise = Color(0xFF32254A)
private val TextC = Color(0xFFF2EDF8)
private val Mute = Color(0xFFA99DC0)
private val Accent = Color(0xFFF2B84B)

class MainActivity : ComponentActivity() {
    private val vm: MainVm by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (vm.channels.isEmpty()) vm.load()
        setContent {
            MaterialTheme(colorScheme = darkColorScheme(background = Bg, surface = PanelBg, primary = Accent, onSurface = TextC)) {
                App(vm)
            }
        }
    }

    // Remote saat panel tertutup: atas/bawah ganti channel, OK/kiri buka daftar
    override fun onKeyDown(keyCode: Int, event: KeyEvent): Boolean {
        if (!vm.panel && vm.current != null) {
            when (keyCode) {
                KeyEvent.KEYCODE_DPAD_UP, KeyEvent.KEYCODE_CHANNEL_UP, KeyEvent.KEYCODE_PAGE_UP -> { vm.step(-1); return true }
                KeyEvent.KEYCODE_DPAD_DOWN, KeyEvent.KEYCODE_CHANNEL_DOWN, KeyEvent.KEYCODE_PAGE_DOWN -> { vm.step(1); return true }
                KeyEvent.KEYCODE_DPAD_CENTER, KeyEvent.KEYCODE_ENTER, KeyEvent.KEYCODE_DPAD_LEFT, KeyEvent.KEYCODE_MENU -> { vm.panel = true; return true }
            }
        }
        return super.onKeyDown(keyCode, event)
    }
}

@Composable
fun App(vm: MainVm) {
    BackHandler(enabled = !vm.panel) { vm.panel = true }

    var toast by remember { mutableStateOf<String?>(null) }
    LaunchedEffect(vm.current, vm.panel) {
        val c = vm.current
        if (!vm.panel && c != null) { toast = c.name; delay(2500); toast = null }
    }

    BoxWithConstraints(Modifier.fillMaxSize().background(Color.Black)) {
        PlayerSurface(vm)
        if (!vm.panel) Box(Modifier.fillMaxSize().pointerInput(Unit) { detectTapGestures { vm.panel = true } })

        vm.playError?.let { Banner(it, Modifier.align(Alignment.Center)) }
        toast?.let { if (!vm.panel) Banner(it, Modifier.align(Alignment.BottomStart).padding(28.dp), 22.sp) }
        if (vm.panel) Panel(vm, if (maxWidth < 600.dp) maxWidth else 440.dp)
    }
}

@Composable
fun Banner(text: String, modifier: Modifier, size: androidx.compose.ui.unit.TextUnit = 18.sp) {
    Text(
        text, color = TextC, fontSize = size,
        modifier = modifier.clip(RoundedCornerShape(12.dp)).background(PanelBg.copy(alpha = 0.92f)).padding(horizontal = 20.dp, vertical = 12.dp),
    )
}

@Composable
fun PlayerSurface(vm: MainVm) {
    val ctx = LocalContext.current
    val exo = remember { ExoPlayer.Builder(ctx).build().apply { playWhenReady = true } }
    val activity = ctx as ComponentActivity

    DisposableEffect(exo) {
        val listener = object : Player.Listener {
            override fun onPlayerError(error: PlaybackException) {
                vm.playError = "Channel ini tidak bisa diputar sekarang. Coba channel lain."
            }
            override fun onPlaybackStateChanged(state: Int) { if (state == Player.STATE_READY) vm.playError = null }
        }
        val obs = LifecycleEventObserver { _, e ->
            if (e == Lifecycle.Event.ON_STOP) exo.pause()
            else if (e == Lifecycle.Event.ON_START && vm.current != null) exo.play()
        }
        exo.addListener(listener)
        activity.lifecycle.addObserver(obs)
        onDispose { exo.removeListener(listener); activity.lifecycle.removeObserver(obs); exo.release() }
    }

    val url = vm.current?.url
    LaunchedEffect(url) {
        if (url != null) { exo.setMediaItem(MediaItem.fromUri(url)); exo.prepare(); exo.play() }
    }

    AndroidView(
        modifier = Modifier.fillMaxSize(),
        factory = { c ->
            PlayerView(c).apply {
                player = exo
                useController = false
                keepScreenOn = true
                isFocusable = false
                isFocusableInTouchMode = false
            }
        },
    )
}

@Composable
fun Panel(vm: MainVm, width: Dp) {
    val groups = vm.groups
    val shown = vm.shown
    val listState = rememberLazyListState()
    val focus = remember { FocusRequester() }
    val target = shown.indexOfFirst { it.id == vm.current?.id }.coerceAtLeast(0)

    // Saat panel dibuka (atau grup berganti), fokus ke channel yang sedang diputar
    LaunchedEffect(vm.group, vm.loading, shown.isEmpty()) {
        if (shown.isNotEmpty()) {
            listState.scrollToItem(target)
            delay(80)
            runCatching { focus.requestFocus() }
        }
    }

    Column(Modifier.fillMaxHeight().width(width).background(PanelBg).padding(20.dp)) {
        Text("Jaki TV", color = TextC, fontSize = 26.sp, fontWeight = FontWeight.Bold)
        Spacer(Modifier.height(14.dp))
        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            items(groups) { g -> Chip(g, g == vm.group) { vm.group = g } }
        }
        Spacer(Modifier.height(14.dp))

        Box(Modifier.weight(1f)) {
            when {
                vm.loading -> Text("Memuat channel...", color = Mute, fontSize = 18.sp)
                vm.error != null -> Column {
                    Text(vm.error!!, color = Mute, fontSize = 16.sp)
                    Spacer(Modifier.height(12.dp))
                    Chip("Coba lagi", false) { vm.load() }
                }
                shown.isEmpty() -> Text("Belum ada channel. Tambahkan lewat halaman /admin.", color = Mute, fontSize = 18.sp)
                else -> LazyColumn(state = listState, verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    itemsIndexed(shown, key = { _, c -> c.id }) { i, c ->
                        ChannelRow(
                            c, c.id == vm.current?.id,
                            if (i == target) Modifier.focusRequester(focus) else Modifier,
                        ) { vm.play(c) }
                    }
                }
            }
        }
        Text("OK untuk menonton. Saat menonton: atas/bawah ganti channel, OK atau kiri membuka daftar.", color = Mute, fontSize = 13.sp)
    }
}

@Composable
fun Chip(label: String, selected: Boolean, onClick: () -> Unit) {
    val src = remember { MutableInteractionSource() }
    val focused by src.collectIsFocusedAsState()
    val shape = RoundedCornerShape(999.dp)
    Text(
        label, fontSize = 16.sp, maxLines = 1,
        color = if (selected) Color(0xFF2A1D00) else TextC,
        fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Normal,
        modifier = Modifier.clip(shape)
            .background(if (selected) Accent else Color.Transparent)
            .border(2.dp, if (focused) Accent else Raise, shape)
            .clickable(interactionSource = src, indication = null, onClick = onClick)
            .padding(horizontal = 16.dp, vertical = 8.dp),
    )
}

@Composable
fun ChannelRow(c: Channel, now: Boolean, modifier: Modifier, onClick: () -> Unit) {
    val src = remember { MutableInteractionSource() }
    val focused by src.collectIsFocusedAsState()
    val shape = RoundedCornerShape(10.dp)
    Row(
        modifier.fillMaxWidth().clip(shape)
            .background(if (focused) Raise else Color.Transparent)
            .border(2.dp, if (focused) Accent else if (now) Raise else Color.Transparent, shape)
            .clickable(interactionSource = src, indication = null, onClick = onClick)
            .padding(horizontal = 12.dp, vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        if (c.logo != null) {
            AsyncImage(
                model = c.logo, contentDescription = null, contentScale = ContentScale.Fit,
                modifier = Modifier.size(44.dp).clip(RoundedCornerShape(8.dp)).background(Color.White),
            )
        } else {
            Box(Modifier.size(44.dp).clip(RoundedCornerShape(8.dp)).background(Raise), contentAlignment = Alignment.Center) {
                Text(c.name.take(1).uppercase(), color = Mute, fontWeight = FontWeight.Bold, fontSize = 18.sp)
            }
        }
        Text(c.name, color = TextC, fontSize = 18.sp, maxLines = 1, overflow = TextOverflow.Ellipsis,
            fontWeight = if (now) FontWeight.SemiBold else FontWeight.Normal)
    }
}
