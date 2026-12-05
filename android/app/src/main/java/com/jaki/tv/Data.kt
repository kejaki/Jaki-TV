package com.jaki.tv

import org.json.JSONArray
import java.net.HttpURLConnection
import java.net.URL

data class Channel(val id: Int, val name: String, val url: String, val logo: String?, val group: String)

object Api {
    fun fetchChannels(): List<Channel> {
        val conn = URL(BuildConfig.BASE_URL + "/api/channels").openConnection() as HttpURLConnection
        conn.connectTimeout = 10_000
        conn.readTimeout = 15_000
        try {
            if (conn.responseCode !in 200..299) error("Server membalas ${conn.responseCode}")
            val arr = JSONArray(conn.inputStream.bufferedReader().readText())
            return (0 until arr.length()).map { i ->
                val o = arr.getJSONObject(i)
                Channel(
                    id = o.getInt("id"),
                    name = o.getString("name"),
                    url = o.getString("url"),
                    logo = if (o.isNull("logo")) null else o.getString("logo").ifBlank { null },
                    group = if (o.isNull("grp")) "Lainnya" else o.getString("grp"),
                )
            }
        } finally {
            conn.disconnect()
        }
    }
}
