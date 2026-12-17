package app.gymtracker.personal;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.content.res.Configuration;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.util.AtomicFile;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;

/** Shows the gym tracker, which is packed inside the app, and links it to the phone. */
public class MainActivity extends Activity {
    // Never change this address: the theme choice is stored under it.
    private static final String HOST = "appassets.androidplatform.net";
    private static final int SAVE = 1;
    private static final int PICK = 2;
    private static final int HEALTH = 3;

    private FrameLayout root;
    private WebView web;
    private byte[] toSave;
    private ValueCallback<Uri[]> picked;
    private boolean kept;
    /** Null before Android 14, which has no built-in Health Connect. */
    private Health health;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        if (Build.VERSION.SDK_INT >= 34) health = new Health(this);
        boolean dark = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)
                == Configuration.UI_MODE_NIGHT_YES;
        root = new FrameLayout(this);
        web = new WebView(this);
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);
        colours(dark);

        // Keep clear of the status bar, the navigation bar and the keyboard.
        if (Build.VERSION.SDK_INT >= 30) {
            root.setOnApplyWindowInsetsListener((v, insets) -> {
                android.graphics.Insets i = insets.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            });
        }

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.addJavascriptInterface(new Phone(), "Phone");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return HOST.equals(r.getUrl().getHost()) ? asset(r.getUrl().getPath()) : null;
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                if (HOST.equals(r.getUrl().getHost())) return false;
                // Study links in the plan open in the phone's browser.
                open(new Intent(Intent.ACTION_VIEW, r.getUrl()), "No browser found");
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (picked != null) picked.onReceiveValue(null);
                picked = cb;
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT)
                        .addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                try {
                    startActivityForResult(i, PICK);
                    return true;
                } catch (ActivityNotFoundException e) {
                    picked = null;
                    say("No file picker found");
                    return false;
                }
            }
        });
        web.loadUrl("https://" + HOST + "/");
    }

    private WebResourceResponse asset(String path) {
        String p = path == null || path.equals("/") ? "/index.html" : path;
        try {
            return new WebResourceResponse(type(p), p.endsWith(".pdf") || p.endsWith(".woff2") ? null : "utf-8",
                    getAssets().open("www" + p));
        } catch (IOException e) {
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not found",
                    Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
        }
    }

    private static String type(String p) {
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".js")) return "text/javascript";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".svg")) return "image/svg+xml";
        if (p.endsWith(".woff2")) return "font/woff2";
        if (p.endsWith(".pdf")) return "application/pdf";
        return "application/octet-stream";
    }

    @SuppressWarnings("deprecation")
    private void colours(boolean dark) {
        int c = dark ? 0xff111113 : 0xfff1f1f3;
        root.setBackgroundColor(c);
        web.setBackgroundColor(c);
        if (Build.VERSION.SDK_INT < 35) {
            getWindow().setStatusBarColor(c);
            getWindow().setNavigationBarColor(c);
        }
        if (Build.VERSION.SDK_INT >= 30) {
            int light = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                    | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            getWindow().getInsetsController().setSystemBarsAppearance(dark ? 0 : light, light);
        } else {
            root.setSystemUiVisibility(dark ? 0
                    : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        }
    }

    private void say(String text) {
        Toast.makeText(this, text, Toast.LENGTH_LONG).show();
    }

    private void open(Intent i, String failed) {
        try {
            startActivity(i);
        } catch (ActivityNotFoundException e) {
            say(failed);
        }
    }

    /** Back closes an open panel first, then goes to the screen before. */
    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        web.evaluateJavascript("window.phoneBack ? window.phoneBack() : false", done -> {
            if ("true".equals(done)) return;
            if (web.canGoBack()) web.goBack();
            else moveTaskToBack(true);
        });
    }

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
        if (code == PICK && picked != null) {
            picked.onReceiveValue(uri == null ? null : new Uri[] {uri});
            picked = null;
        } else if (code == SAVE) {
            byte[] bytes = toSave;
            toSave = null;
            if (uri == null) return;
            try (OutputStream out = getContentResolver().openOutputStream(uri, "wt")) {
                if (bytes == null || out == null) throw new IOException();
                out.write(bytes);
                out.flush();
                say("Saved");
            } catch (IOException | SecurityException e) {
                say("Could not save the file. Try again.");
            }
        }
    }

    private void sendHealth() {
        if (health == null) return;
        health.read(json -> {
            if (!isDestroyed()) web.evaluateJavascript("window.phoneHealth && window.phoneHealth(" + json + ")", null);
        });
    }

    @Override
    protected void onResume() {
        super.onResume();
        sendHealth();
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] names, int[] results) {
        super.onRequestPermissionsResult(code, names, results);
        if (code != HEALTH) return;
        boolean any = false;
        for (int r : results) any |= r == android.content.pm.PackageManager.PERMISSION_GRANTED;
        if (!any) say("Nothing was allowed. You can turn it on in Health Connect.");
        sendHealth();
    }

    @Override
    protected void onDestroy() {
        root.removeAllViews();
        web.destroy();
        super.onDestroy();
    }

    private static byte[] read(InputStream in) throws IOException {
        try (InputStream i = in) {
            java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
            byte[] buf = new byte[16384];
            for (int n; (n = i.read(buf)) > 0; ) out.write(buf, 0, n);
            return out.toByteArray();
        }
    }

    private Uri cached(String name, byte[] bytes) throws IOException {
        File dir = new File(getCacheDir(), "share");
        File[] old = dir.listFiles();
        if (old != null) for (File f : old) f.delete();
        dir.mkdirs();
        try (FileOutputStream out = new FileOutputStream(new File(dir, name))) {
            out.write(bytes);
        }
        return Uri.parse("content://app.gymtracker.personal.files/" + Uri.encode(name));
    }

    private void saveAs(String name, String mime, byte[] bytes) {
        runOnUiThread(() -> {
            toSave = bytes;
            Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType(mime).putExtra(Intent.EXTRA_TITLE, name);
            try {
                startActivityForResult(i, SAVE);
            } catch (ActivityNotFoundException e) {
                say("No place to save files found");
            }
        });
    }

    /** What the app's screens may ask the phone to do. Only the packed pages can reach this. */
    private class Phone {
        private final AtomicFile data = new AtomicFile(new File(getFilesDir(), "data.json"));
        private final AtomicFile before = new AtomicFile(new File(getFilesDir(), "data-before.json"));

        private String text(AtomicFile f) {
            try {
                return new String(read(f.openRead()), StandardCharsets.UTF_8);
            } catch (IOException e) {
                return "";
            }
        }

        private boolean write(AtomicFile f, String text) {
            FileOutputStream out = null;
            try {
                out = f.startWrite();
                out.write(text.getBytes(StandardCharsets.UTF_8));
                f.finishWrite(out);
                return true;
            } catch (IOException e) {
                if (out != null) f.failWrite(out);
                return false;
            }
        }

        @JavascriptInterface
        public synchronized String load() { return text(data); }

        /** The workouts as they were when the app was opened the time before. */
        @JavascriptInterface
        public synchronized String loadBefore() { return text(before); }

        /** Keeps a second copy, made only after the first one was read without trouble. */
        @JavascriptInterface
        public synchronized void keep() {
            if (kept) return;
            kept = true;
            String now = text(data);
            if (!now.isEmpty()) write(before, now);
        }

        @JavascriptInterface
        public synchronized boolean store(String text) { return write(data, text); }

        @JavascriptInterface
        public void share(String name, String text) {
            try {
                Uri uri = cached(name, text.getBytes(StandardCharsets.UTF_8));
                Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain")
                        .putExtra(Intent.EXTRA_STREAM, uri).putExtra(Intent.EXTRA_SUBJECT, "Gym tracker data")
                        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                i.setClipData(ClipData.newRawUri(name, uri));
                runOnUiThread(() -> open(Intent.createChooser(i, "Share workouts")
                        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION), "Nothing to share with"));
            } catch (IOException e) {
                runOnUiThread(() -> say("Could not share. Try again."));
            }
        }

        @JavascriptInterface
        public void save(String name, String text) {
            saveAs(name, "application/json", text.getBytes(StandardCharsets.UTF_8));
        }

        @JavascriptInterface
        public void plan(boolean save) {
            try {
                byte[] pdf = read(getAssets().open("www/plan/plan.pdf"));
                if (save) {
                    saveAs("my-workout-plan.pdf", "application/pdf", pdf);
                    return;
                }
                Uri uri = cached("my-workout-plan.pdf", pdf);
                Intent i = new Intent(Intent.ACTION_VIEW).setDataAndType(uri, "application/pdf")
                        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                runOnUiThread(() -> open(i, "No PDF app found. Use Save PDF instead."));
            } catch (IOException e) {
                runOnUiThread(() -> say("The plan is missing from this app"));
            }
        }

        @JavascriptInterface
        public boolean hasHealth() { return health != null; }

        @JavascriptInterface
        public void healthRead() { runOnUiThread(MainActivity.this::sendHealth); }

        @JavascriptInterface
        public void healthAsk() {
            runOnUiThread(() -> { if (health != null) health.ask(HEALTH); });
        }

        @JavascriptInterface
        public void healthSettings() {
            runOnUiThread(() -> {
                if (health == null || !health.openSettings()) say("Health Connect was not found on this phone");
            });
        }

        @JavascriptInterface
        public void awake(boolean on) {
            runOnUiThread(() -> {
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }

        @JavascriptInterface
        public void buzz() {
            Vibrator v = getSystemService(Vibrator.class);
            if (v != null) v.vibrate(VibrationEffect.createWaveform(new long[] {0, 200, 100, 200}, -1));
        }

        @JavascriptInterface
        public void theme(boolean dark) { runOnUiThread(() -> colours(dark)); }
    }
}
