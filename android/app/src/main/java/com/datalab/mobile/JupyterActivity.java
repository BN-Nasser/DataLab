package com.datalab.mobile;

import android.annotation.SuppressLint;
import android.os.Bundle;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.appcompat.app.AppCompatActivity;

/** Opens a local Jupyter server (Termux) at 127.0.0.1 in a plain WebView. */
public class JupyterActivity extends AppCompatActivity {
    WebView web;
    @SuppressLint("SetJavaScriptEnabled")
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        web = new WebView(this);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        web.setBackgroundColor(0xFF070B14);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, android.webkit.WebResourceRequest r) {
                String h = r.getUrl().getHost();
                return !("127.0.0.1".equals(h) || "localhost".equals(h));
            }
            @Override public void onReceivedError(WebView v, android.webkit.WebResourceRequest r, android.webkit.WebResourceError e) {
                if (r.isForMainFrame()) v.loadData("<body style='background:#070B14;color:#E8EEFB;font-family:sans-serif;padding:24px'><h3>Jupyter is not running</h3><p>Open Termux and run <code>lab</code>, then come back and reload.</p></body>", "text/html", "utf-8");
            }
        });
        web.setWebChromeClient(new WebChromeClient());
        String url = getIntent().getStringExtra("url");
        if (url == null || !(url.startsWith("http://127.0.0.1") || url.startsWith("http://localhost"))) url = "http://127.0.0.1:8888/lab";
        web.loadUrl(url);
    }
    @Override public void onBackPressed() { if (web.canGoBack()) web.goBack(); else super.onBackPressed(); }
}
