// ChiziNi Order — اپ مستقل ثبت سفارش چیزینی — نویسنده: ChiziNi team
// WebView سبک: آدرس سرور از assets/app_url.txt یا تنظیم کاربر (SharedPreferences)؛
// در نبود ارتباط، صفحهٔ آفلاین برندشدهٔ assets/www/offline.html با دکمهٔ تلاش دوباره.
// سفارش‌های ثبت‌شده روی سرور چیزینی (chizini.ir/order) فاکتور رسمی می‌گیرند و
// به ایمیل شرکت و پنل‌های مدیر/ادمین ارسال می‌شوند.
package com.chizini.order;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.Menu;
import android.view.MenuItem;
import android.view.View;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.EditText;

import java.io.BufferedReader;
import java.io.InputStreamReader;

public class MainActivity extends Activity {

    private static final String PREFS = "chizini_order_prefs";
    private static final String KEY_URL = "server_url";
    private static final String OFFLINE_PAGE = "file:///android_asset/www/offline.html";

    private WebView web;
    private String serverUrl = "";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        web = new WebView(this);
        setContentView(web);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setTextZoom(100);

        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                view.loadUrl(url);
                return true;
            }
        });

        SharedPreferences p = getSharedPreferences(PREFS, MODE_PRIVATE);
        serverUrl = p.getString(KEY_URL, "");
        if (serverUrl == null || serverUrl.trim().isEmpty()) {
            serverUrl = readAssetUrl();
        }
        loadServer();
    }

    private String readAssetUrl() {
        try {
            BufferedReader r = new BufferedReader(new InputStreamReader(getAssets().open("app_url.txt"), "UTF-8"));
            String line = r.readLine();
            r.close();
            return line == null ? "" : line.trim();
        } catch (Exception e) {
            return "";
        }
    }

    private void loadServer() {
        if (serverUrl != null && serverUrl.startsWith("http")) {
            web.loadUrl(serverUrl);
        } else {
            web.loadUrl(OFFLINE_PAGE);
        }
    }

    @Override
    public boolean onCreateOptionsMenu(Menu menu) {
        menu.add(0, 1, 0, getString(R.string.menu_reload));
        menu.add(0, 2, 0, getString(R.string.menu_set_url));
        return true;
    }

    @Override
    public boolean onOptionsItemSelected(MenuItem item) {
        if (item.getItemId() == 1) {
            loadServer();
            return true;
        }
        if (item.getItemId() == 2) {
            final EditText input = new EditText(this);
            input.setText(serverUrl);
            input.setTextDirection(View.TEXT_DIRECTION_LTR);
            new AlertDialog.Builder(this)
                    .setTitle(getString(R.string.menu_set_url))
                    .setMessage("آدرس کامل سرور ChiziNi Order را وارد کنید (پیش‌فرض: https://www.chizini.ir/order)")
                    .setView(input)
                    .setPositiveButton("ذخیره و اتصال", (d, w) -> {
                        String u = input.getText().toString().trim();
                        if (!u.startsWith("http://") && !u.startsWith("https://")) u = "https://" + u;
                        serverUrl = u;
                        getSharedPreferences(PREFS, MODE_PRIVATE).edit().putString(KEY_URL, serverUrl).apply();
                        loadServer();
                    })
                    .setNegativeButton("انصراف", null)
                    .show();
            return true;
        }
        return super.onOptionsItemSelected(item);
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_BACK && web.canGoBack()) {
            web.goBack();
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }
}
