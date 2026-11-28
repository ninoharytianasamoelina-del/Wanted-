package com.nino.allinone

import android.annotation.SuppressLint
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.webkit.CookieManager
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView

    private val overlayPermissionLauncher =
        registerForActivityResult(ActivityResultContracts.StartActivityForResult()) {
            if (Settings.canDrawOverlays(this)) {
                startBubbleService()
            } else {
                Toast.makeText(
                    this,
                    "Autorisez « Afficher par-dessus les autres applications » pour activer la bulle externe.",
                    Toast.LENGTH_LONG
                ).show()
            }
        }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        webView = findViewById(R.id.mainWebView)
        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
        }
        CookieManager.getInstance().setAcceptCookie(true)
        CookieManager.getInstance().setAcceptThirdPartyCookies(webView, true)

        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
            ): Boolean {
                return false
            }
        }

        // Remplacez par votre URL publiée Cloud Run / Vercel lors de la compilation APK
        webView.loadUrl(BuildConfig.NINO_APP_URL)

        findViewById<Button>(R.id.btnEnableBubble).setOnClickListener {
            requestOverlayPermissionAndStart()
        }
    }

    override fun onStop() {
        super.onStop()
        // Maintenir la bulle flottante lorsque l'application passe en arrière-plan
        if (Settings.canDrawOverlays(this)) {
            startBubbleService()
        }
    }

    private fun requestOverlayPermissionAndStart() {
        if (Settings.canDrawOverlays(this)) {
            startBubbleService()
        } else {
            val intent = Intent(
                Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                Uri.parse("package:$packageName")
            )
            overlayPermissionLauncher.launch(intent)
        }
    }

    private fun startBubbleService() {
        val intent = Intent(this, NinoFloatingBubbleService::class.java)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            startForegroundService(intent)
        } else {
            startService(intent)
        }
    }
}
