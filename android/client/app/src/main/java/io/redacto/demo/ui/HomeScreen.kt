package io.redacto.demo.ui

import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import io.redacto.demo.BuildConfig

@Composable
fun HomeScreen(onSignUp: () -> Unit) {
    Page {
        Spacer(Modifier.height(48.dp))
        Text("Demo App", style = MaterialTheme.typography.displaySmall, color = MaterialTheme.colorScheme.primary)
        Text("Sign up, see your account, log out.", style = MaterialTheme.typography.titleMedium)
        Text(
            "This sample app stands in for a Redacto customer's product. Sign up with any " +
                "name and email: there is no password.",
            style = MaterialTheme.typography.bodyLarge,
        )
        Button(onClick = onSignUp, modifier = Modifier.fillMaxWidth()) { Text("Sign up") }
        Spacer(Modifier.height(24.dp))
        Text(
            "Demo server: ${BuildConfig.BACKEND_URL}",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}
