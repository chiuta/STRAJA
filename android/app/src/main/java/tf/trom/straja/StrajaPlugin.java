package tf.trom.straja;

import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.view.WindowManager;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

import androidx.activity.result.ActivityResult;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.List;

@CapacitorPlugin(name = "Straja")
public class StrajaPlugin extends Plugin {

    @PluginMethod
    public void info(PluginCall call) {
        JSObject o = new JSObject();
        o.put("sdk", Build.VERSION.SDK_INT);
        o.put("manufacturer", Build.MANUFACTURER);
        o.put("model", Build.MODEL);
        call.resolve(o);
    }

    @PluginMethod
    public void scan(PluginCall call) {
        try {
            AccessScanner.Result r = AccessScanner.scan(getContext());
            JSArray apps = new JSArray();
            for (AccessScanner.App a : r.apps) {
                JSObject o = new JSObject();
                o.put("pkg", a.pkg);
                o.put("label", a.label);
                o.put("system", a.system);
                o.put("notif", a.notif);
                o.put("a11y", a.a11y);
                o.put("readsScreen", a.readsScreen);
                o.put("assistant", a.assistant);
                o.put("ime", a.ime);
                o.put("imeActive", a.imeActive);
                o.put("net", a.net);
                o.put("projection", a.projection);
                JSArray perms = new JSArray();
                for (String p : a.perms) perms.put(p);
                o.put("perms", perms);
                JSArray decl = new JSArray();
                for (String p : a.declared) decl.put(p);
                o.put("declared", decl);
                apps.put(o);
            }
            JSObject out = new JSObject();
            out.put("apps", apps);
            out.put("assistantPkg", r.assistantPkg == null ? "" : r.assistantPkg);
            out.put("ts", System.currentTimeMillis());
            call.resolve(out);
        } catch (Exception e) {
            call.reject("scan_failed: " + e.getMessage());
        }
    }

    @PluginMethod
    public void openSettings(PluginCall call) {
        String target = call.getString("target", "app");
        String pkg = call.getString("pkg", "");
        Intent i;
        switch (target) {
            case "notifications":
                i = new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS);
                break;
            case "accessibility":
                i = new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS);
                break;
            case "assistant":
                i = new Intent(Settings.ACTION_VOICE_INPUT_SETTINGS);
                break;
            case "ownlistener":
                if (Build.VERSION.SDK_INT >= 30) {
                    i = new Intent(Settings.ACTION_NOTIFICATION_LISTENER_DETAIL_SETTINGS);
                    i.putExtra(Settings.EXTRA_NOTIFICATION_LISTENER_COMPONENT_NAME,
                            new android.content.ComponentName(getContext(), ExposureListener.class).flattenToString());
                } else {
                    i = new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS);
                }
                break;
            case "keyboard":
                i = new Intent(Settings.ACTION_INPUT_METHOD_SETTINGS);
                break;
            case "users":
                i = new Intent("android.settings.USER_SETTINGS");
                break;
            case "privatespace":
                i = new Intent("android.settings.PRIVATE_SPACE_SETTINGS");
                break;
            case "privacy":
                i = new Intent(Settings.ACTION_PRIVACY_SETTINGS);
                break;
            case "files":
                i = Build.VERSION.SDK_INT >= 30
                        ? new Intent(Settings.ACTION_MANAGE_ALL_FILES_ACCESS_PERMISSION)
                        : new Intent(Settings.ACTION_INTERNAL_STORAGE_SETTINGS);
                break;
            case "overlay":
                i = new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION);
                break;
            default:
                if (pkg == null || pkg.isEmpty()) {
                    call.reject("missing_pkg");
                    return;
                }
                i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + pkg));
        }
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception first) {
            try {
                Intent s = new Intent(Settings.ACTION_SETTINGS);
                s.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(s);
                call.resolve();
            } catch (Exception second) {
                call.reject("settings_unavailable");
            }
        }
    }

    // ---- versiune nouă: doar la atingerea butonului, deschide pagina de lansări în browser ----

    /** Adresă fixă, fără date de pe telefon; aplicația nu face nicio cerere de rețea (nu are INTERNET). */
    private static final String RELEASES_URL = "https://github.com/chiuta/STRAJA/releases";

    @PluginMethod
    public void openReleases(PluginCall call) {
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(RELEASES_URL));
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject("browser_unavailable");
        }
    }

    // ---- monitorizare ----

    @PluginMethod
    public void watch(PluginCall call) {
        boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled", true));
        if (enabled) {
            Integer m = call.getInt("minutes", 30);
            int minutes = m == null ? 30 : m;
            if (!Watcher.hasBaseline(getContext())) Watcher.saveBaseline(getContext());
            boolean ok = WatchJobService.schedule(getContext(), minutes);
            if (!ok) {
                call.reject("schedule_failed");
                return;
            }
        } else {
            WatchJobService.cancel(getContext());
        }
        watchStatus(call);
    }

    @PluginMethod
    public void setTexts(PluginCall call) {
        Watcher.setTexts(getContext(), call.getObject("texts"));
        call.resolve();
    }

    @PluginMethod
    public void watchStatus(PluginCall call) {
        JSObject o = new JSObject();
        o.put("watching", WatchJobService.isScheduled(getContext()));
        o.put("hasBaseline", Watcher.hasBaseline(getContext()));
        call.resolve(o);
    }

    @PluginMethod
    public void checkNow(PluginCall call) {
        List<JSONObject> fresh = Watcher.check(getContext(), false);
        JSArray arr = new JSArray();
        for (JSONObject e : fresh) arr.put(e);
        JSObject o = new JSObject();
        o.put("events", arr);
        call.resolve(o);
    }

    @PluginMethod
    public void events(PluginCall call) {
        JSObject o = new JSObject();
        o.put("events", Watcher.events(getContext()));
        call.resolve(o);
    }

    @PluginMethod
    public void clearEvents(PluginCall call) {
        Watcher.clearEvents(getContext());
        call.resolve();
    }

    @PluginMethod
    public void acceptBaseline(PluginCall call) {
        Watcher.saveBaseline(getContext());
        call.resolve();
    }

    // ---- momeala: notificare-capcană ----

    @PluginMethod
    public void decoyStart(PluginCall call) {
        boolean ok = Decoy.start(getContext(),
                call.getString("title", "Verification"),
                call.getString("text", "Your code is 493 201."),
                call.getString("reply", "Reply"),
                call.getString("read", "Mark as read"),
                call.getString("channel", "Decoy test"));
        if (!ok) {
            call.reject("notifications_denied");
            return;
        }
        decoyStatus(call);
    }

    @PluginMethod
    public void decoyStop(PluginCall call) {
        Decoy.stop(getContext());
        decoyStatus(call);
    }

    @PluginMethod
    public void decoyStatus(PluginCall call) {
        android.content.SharedPreferences p = Watcher.prefs(getContext());
        JSObject o = new JSObject();
        o.put("active", p.getBoolean("decoyActive", false));
        o.put("started", p.getLong("decoyStart", 0));
        o.put("present", Decoy.present(getContext()));
        JSArray arr = new JSArray();
        try {
            JSONArray src = new JSONArray(p.getString("decoyEvents", "[]"));
            for (int i = 0; i < src.length(); i++) arr.put(src.getJSONObject(i));
        } catch (Exception ignored) {
            // jurnal ilizibil: îl tratăm ca gol
        }
        o.put("events", arr);
        call.resolve(o);
    }

    // ---- oglinda: ecran nativ care numără interogările de accesibilitate ----

    @PluginMethod
    public void mirror(PluginCall call) {
        Intent i = new Intent(getContext(), MirrorActivity.class);
        Integer sec = call.getInt("seconds", 20);
        i.putExtra("seconds", sec == null ? 20 : sec);
        for (String k : new String[] {"title", "text", "count", "done"}) {
            String v = call.getString(k);
            if (v != null) i.putExtra(k, v);
        }
        startActivityForResult(call, i, "mirrorResult");
    }

    @ActivityCallback
    private void mirrorResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Intent d = result == null ? null : result.getData();
        JSObject o = new JSObject();
        o.put("reads", d == null ? 0 : d.getIntExtra("reads", 0));
        o.put("actions", d == null ? 0 : d.getIntExtra("actions", 0));
        o.put("touches", d == null ? 0 : d.getIntExtra("touches", 0));
        o.put("ms", d == null ? 0 : d.getLongExtra("ms", 0));
        o.put("completed", d != null);
        call.resolve(o);
    }

    // ---- ascultătorul opțional: proba blindării și jurnalul de expunere ----

    @PluginMethod
    public void listenerStatus(PluginCall call) {
        android.content.SharedPreferences p = Watcher.prefs(getContext());
        JSObject o = new JSObject();
        o.put("enabled", ExposureListener.enabled(getContext()));
        o.put("journalOn", p.getBoolean("journalOn", false));
        o.put("journalScope", p.getString("journalPkgs", ""));
        o.put("today", ExposureListener.today());
        long until = p.getLong("probeUntil", 0);
        JSObject pr = new JSObject();
        pr.put("active", System.currentTimeMillis() < until);
        pr.put("until", until);
        pr.put("pkg", p.getString("probePkg", ""));
        pr.put("code", p.getString("probeCode", ""));
        pr.put("seen", p.getInt("probeSeen", 0));
        pr.put("exposed", p.getBoolean("probeExposed", false));
        pr.put("hitPkg", p.getString("probeHitPkg", ""));
        o.put("probe", pr);
        try {
            o.put("journal", new JSONObject(p.getString("journal", "{}")));
        } catch (Exception e) {
            o.put("journal", new JSONObject());
        }
        call.resolve(o);
    }

    @PluginMethod
    public void probeStart(PluginCall call) {
        Integer m = call.getInt("minutes", 5);
        int minutes = m == null ? 5 : Math.max(1, Math.min(60, m));
        Watcher.prefs(getContext()).edit()
                .putString("probePkg", call.getString("pkg", ""))
                .putString("probeCode", call.getString("code", ""))
                .putLong("probeUntil", System.currentTimeMillis() + minutes * 60000L)
                .putInt("probeSeen", 0)
                .putBoolean("probeExposed", false)
                .putString("probeHitPkg", "")
                .apply();
        listenerStatus(call);
    }

    @PluginMethod
    public void probeStop(PluginCall call) {
        Watcher.prefs(getContext()).edit().putLong("probeUntil", 0).apply();
        listenerStatus(call);
    }

    @PluginMethod
    public void journalSet(PluginCall call) {
        android.content.SharedPreferences.Editor e = Watcher.prefs(getContext()).edit();
        e.putBoolean("journalOn", Boolean.TRUE.equals(call.getBoolean("enabled", false)));
        String scope = call.getString("scope");
        if (scope != null) e.putString("journalPkgs", scope);
        if (Boolean.TRUE.equals(call.getBoolean("clear", false))) e.putString("journal", "{}");
        e.apply();
        listenerStatus(call);
    }

    // ---- retragere directă prin Shizuku (experimental) ----

    @PluginMethod
    public void shizukuStatus(PluginCall call) {
        JSObject o = new JSObject();
        boolean running = Shiz.running();
        o.put("installed", Shiz.installed(getContext()));
        o.put("running", running);
        o.put("granted", running && Shiz.granted());
        call.resolve(o);
    }

    @PluginMethod
    public void shizukuRequest(PluginCall call) {
        if (!Shiz.running()) {
            call.reject("shizuku_not_running");
            return;
        }
        if (!Shiz.granted() && !Shiz.request(4711)) {
            call.reject("shizuku_request_failed");
            return;
        }
        shizukuStatus(call);
    }

    @PluginMethod
    public void revoke(final PluginCall call) {
        final String pkg = call.getString("pkg", "");
        final java.util.List<String> kinds = new java.util.ArrayList<>();
        try {
            JSArray arr = call.getArray("kinds");
            if (arr != null) for (Object k : arr.toList()) kinds.add(String.valueOf(k));
        } catch (Exception ignored) {
            // listă invalidă: tratată ca goală
        }
        if (pkg == null || pkg.isEmpty() || kinds.isEmpty()) {
            call.reject("missing_arguments");
            return;
        }
        if (!Shiz.validPackage(pkg)) {
            call.reject("invalid_package");
            return;
        }
        if (!Shiz.granted()) {
            call.reject("shizuku_not_granted");
            return;
        }
        new Thread(new Runnable() {
            @Override
            public void run() {
                java.util.List<String> failed = Shiz.revoke(getContext(), pkg, kinds);
                JSObject o = new JSObject();
                o.put("ok", failed.isEmpty());
                JSArray f = new JSArray();
                for (String x : failed) f.put(x);
                o.put("failed", f);
                call.resolve(o);
            }
        }).start();
    }

    @PluginMethod
    public void autoRevoke(PluginCall call) {
        Integer id = call.getInt("id");
        Double at = call.getDouble("at");
        String pkg = call.getString("pkg", "");
        if (id == null || !Shiz.validPackage(pkg)) {
            call.reject("missing_arguments");
            return;
        }
        if (Boolean.TRUE.equals(call.getBoolean("cancel", false))) {
            AutoRevoke.cancel(getContext(), id);
        } else {
            if (at == null) {
                call.reject("missing_arguments");
                return;
            }
            AutoRevoke.schedule(getContext(), id, at.longValue(), pkg, call.getString("label", pkg),
                    call.getString("title", "STRAJA"), call.getString("ok", "Access withdrawn from {app}."),
                    call.getString("fail", "Could not withdraw the access of {app}."), call.getString("channel", "STRAJA"));
        }
        call.resolve();
    }

    // ---- martorul de captură: Android anunță aplicația când propriul ecran e capturat (14+) sau înregistrat (15+) ----

    private Object shotCallback;
    private Object recCallback;
    private volatile boolean recording;

    @Override
    protected void handleOnStart() {
        super.handleOnStart();
        AutoRevoke.rearm(getContext());
        try {
            if (Build.VERSION.SDK_INT >= 34 && shotCallback == null) shotCallback = Capture34.register(this);
            if (Build.VERSION.SDK_INT >= 35 && recCallback == null) recCallback = Capture35.register(this);
        } catch (Throwable ignored) {
            // permisiune refuzată de producător sau API indisponibil: martorul rămâne inactiv
        }
    }

    @Override
    protected void handleOnStop() {
        try {
            if (Build.VERSION.SDK_INT >= 34 && shotCallback != null) Capture34.unregister(this, shotCallback);
            if (Build.VERSION.SDK_INT >= 35 && recCallback != null) Capture35.unregister(this, recCallback);
        } catch (Throwable ignored) {
            // nimic de anulat
        }
        shotCallback = null;
        recCallback = null;
        super.handleOnStop();
    }

    void onShot() {
        android.content.SharedPreferences p = Watcher.prefs(getContext());
        int n = p.getInt("shots", 0) + 1;
        long now = System.currentTimeMillis();
        p.edit().putInt("shots", n).putLong("shotLast", now).apply();
        JSObject o = new JSObject();
        o.put("kind", "shot");
        o.put("shots", n);
        o.put("t", now);
        notifyListeners("capture", o);
    }

    void onRecording(boolean on) {
        recording = on;
        JSObject o = new JSObject();
        o.put("kind", "rec");
        o.put("on", on);
        o.put("t", System.currentTimeMillis());
        notifyListeners("capture", o);
    }

    @PluginMethod
    public void captureStatus(PluginCall call) {
        android.content.SharedPreferences p = Watcher.prefs(getContext());
        JSObject o = new JSObject();
        o.put("shot", Build.VERSION.SDK_INT >= 34);
        o.put("rec", Build.VERSION.SDK_INT >= 35);
        o.put("recording", recording);
        o.put("shots", p.getInt("shots", 0));
        o.put("last", p.getLong("shotLast", 0));
        call.resolve(o);
    }

    @androidx.annotation.RequiresApi(34)
    private static final class Capture34 {
        static Object register(final StrajaPlugin plugin) {
            android.app.Activity.ScreenCaptureCallback cb = new android.app.Activity.ScreenCaptureCallback() {
                @Override
                public void onScreenCaptured() {
                    plugin.onShot();
                }
            };
            plugin.getActivity().registerScreenCaptureCallback(plugin.getContext().getMainExecutor(), cb);
            return cb;
        }

        static void unregister(StrajaPlugin plugin, Object cb) {
            plugin.getActivity().unregisterScreenCaptureCallback((android.app.Activity.ScreenCaptureCallback) cb);
        }
    }

    @androidx.annotation.RequiresApi(35)
    private static final class Capture35 {
        static Object register(final StrajaPlugin plugin) {
            java.util.function.Consumer<Integer> cb = new java.util.function.Consumer<Integer>() {
                @Override
                public void accept(Integer state) {
                    plugin.onRecording(state != null && state == WindowManager.SCREEN_RECORDING_STATE_VISIBLE);
                }
            };
            int state = plugin.getActivity().getWindowManager()
                    .addScreenRecordingCallback(plugin.getContext().getMainExecutor(), cb);
            plugin.recording = state == WindowManager.SCREEN_RECORDING_STATE_VISIBLE;
            return cb;
        }

        @SuppressWarnings("unchecked")
        static void unregister(StrajaPlugin plugin, Object cb) {
            plugin.getActivity().getWindowManager()
                    .removeScreenRecordingCallback((java.util.function.Consumer<Integer>) cb);
        }
    }

    // ---- ecranul propriu: împiedică capturile și citirea lui de către asistenți/agenți ----

    @PluginMethod
    public void setSecure(PluginCall call) {
        final boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled", true));
        Watcher.prefs(getContext()).edit().putBoolean("secure", enabled).apply();
        getActivity().runOnUiThread(new Runnable() {
            @Override
            public void run() {
                if (enabled) {
                    getActivity().getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
                } else {
                    getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
                }
            }
        });
        JSObject o = new JSObject();
        o.put("secure", enabled);
        call.resolve(o);
    }

    @PluginMethod
    public void getSecure(PluginCall call) {
        JSObject o = new JSObject();
        o.put("secure", Watcher.prefs(getContext()).getBoolean("secure", true));
        call.resolve(o);
    }
}
