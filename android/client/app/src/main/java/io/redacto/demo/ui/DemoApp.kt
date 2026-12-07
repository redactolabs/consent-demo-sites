package io.redacto.demo.ui

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import io.redacto.demo.AppViewModel
import io.redacto.demo.BuildConfig
import io.redacto.demo.Screen
import io.redacto.demo.data.BackendApi

private val factory = viewModelFactory {
    initializer { AppViewModel(BackendApi(BuildConfig.BACKEND_URL)) }
}

/** Three screens, chosen by the view model's state. */
@Composable
fun DemoApp(vm: AppViewModel = viewModel(factory = factory)) {
    val state by vm.state.collectAsStateWithLifecycle()

    when (state.screen) {
        Screen.Home -> HomeScreen(onSignUp = vm::openSignUp)
        Screen.SignUp -> SignUpScreen(state = state, vm = vm)
        Screen.Dashboard -> DashboardScreen(state = state, vm = vm)
    }
}
