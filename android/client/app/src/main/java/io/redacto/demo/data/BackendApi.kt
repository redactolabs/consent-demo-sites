package io.redacto.demo.data

import java.io.IOException
import java.util.concurrent.TimeUnit
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import kotlinx.serialization.SerializationException
import kotlinx.serialization.json.Json
import okhttp3.Call
import okhttp3.Callback
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import okhttp3.Response

@Serializable
data class User(val id: String, val email: String, val name: String)

/** `POST /api/auth/login`. The dashboard reads the user from `GET /api/me`. */
@Serializable
data class LoginResponse(@SerialName("session_token") val sessionToken: String)

@Serializable
private data class MeResponse(val user: User)

@Serializable
internal data class ErrorBody(val error: String)

@Serializable
private data class LoginRequest(val email: String, val name: String? = null)

/**
 * A failed call to the demo server.
 *
 * [status] is the server's HTTP status, or 0 when it could not be reached or
 * sent something this app can't read. 401 means the session is gone.
 */
class BackendException(
    val status: Int,
    override val message: String,
    cause: Throwable? = null,
) : Exception(message, cause) {
    val isSessionGone: Boolean get() = status == 401
}

/** Every call the app makes to the demo server. */
class BackendApi(
    private val baseUrl: String,
    private val http: OkHttpClient = defaultClient,
) {
    /** Demo login: no password. A real app verifies the email before trusting it. */
    suspend fun login(email: String, name: String?): LoginResponse =
        decode(send(post("/api/auth/login", json.encodeToString(LoginRequest.serializer(), LoginRequest(email, name)))))

    suspend fun me(sessionToken: String): User = decode<MeResponse>(send(get("/api/me", sessionToken))).user

    suspend fun logout(sessionToken: String) {
        send(post("/api/auth/logout", "{}", sessionToken))
    }

    private fun get(path: String, sessionToken: String): Request =
        Request.Builder()
            .url(baseUrl + path)
            .get()
            .header("Authorization", "Bearer $sessionToken")
            .build()

    private fun post(path: String, body: String, sessionToken: String? = null): Request =
        Request.Builder()
            .url(baseUrl + path)
            .post(body.toRequestBody(JSON))
            .apply { if (sessionToken != null) header("Authorization", "Bearer $sessionToken") }
            .build()

    /** Returns the body of a 2xx answer; anything else becomes a [BackendException]. */
    private suspend fun send(request: Request): String {
        val (status, body) = try {
            http.newCall(request).await()
        } catch (e: IOException) {
            throw BackendException(
                status = 0,
                message = "Could not reach the demo server at $baseUrl (${e.message ?: e.javaClass.simpleName}).",
                cause = e,
            )
        }
        if (status !in 200..299) throw parseError(status, body)
        return body
    }

    private inline fun <reified T> decode(body: String): T = try {
        json.decodeFromString(body)
    } catch (e: SerializationException) {
        throw BackendException(0, "The demo server sent a response this app does not understand.", cause = e)
    } catch (e: IllegalArgumentException) {
        throw BackendException(0, "The demo server sent a response this app does not understand.", cause = e)
    }

    companion object {
        private val JSON = "application/json; charset=utf-8".toMediaType()

        internal val json = Json { ignoreUnknownKeys = true }

        private val defaultClient: OkHttpClient by lazy {
            OkHttpClient.Builder()
                .connectTimeout(10, TimeUnit.SECONDS)
                .readTimeout(10, TimeUnit.SECONDS)
                .build()
        }

        /**
         * Turns an error answer into a [BackendException]. The server's errors are
         * `{ error }`; anything else (a proxy's HTML page, an empty body) still
         * yields a readable message.
         */
        internal fun parseError(status: Int, body: String): BackendException {
            val parsed = try {
                json.decodeFromString(ErrorBody.serializer(), body)
            } catch (e: SerializationException) {
                null
            } catch (e: IllegalArgumentException) {
                null
            }
            return BackendException(
                status = status,
                message = parsed?.error?.takeIf { it.isNotBlank() } ?: "The demo server answered HTTP $status.",
            )
        }
    }
}

/** Runs the call on OkHttp's threads and cancels it if the coroutine is cancelled. */
private suspend fun Call.await(): Pair<Int, String> = suspendCancellableCoroutine { continuation ->
    continuation.invokeOnCancellation { cancel() }
    enqueue(
        object : Callback {
            override fun onFailure(call: Call, e: IOException) {
                continuation.resumeWithException(e)
            }

            override fun onResponse(call: Call, response: Response) {
                try {
                    val result = response.use { it.code to it.body?.string().orEmpty() }
                    continuation.resume(result)
                } catch (e: IOException) {
                    continuation.resumeWithException(e)
                }
            }
        },
    )
}
