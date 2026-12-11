package tf.trom.straja;

import android.content.Context;
import android.content.pm.PackageManager;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.lang.reflect.Method;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Retragere directă prin Shizuku (opțional, pentru utilizatori avansați).
 * Shizuku este o aplicație separată care dă drepturi de shell (ADB) aplicațiilor aprobate de utilizator.
 * Toate apelurile sunt făcute prin reflexie: dacă biblioteca sau serviciul lipsesc, funcția e doar indisponibilă.
 * EXPERIMENTAL: comenzile de sistem diferă între versiunile de Android.
 */
final class Shiz {

    static final String MANAGER = "moe.shizuku.privileged.api";
    private static final String CLS = "rikka.shizuku.Shizuku";

    /** eticheta scurtă din audit -> permisiunile Android corespunzătoare */
    static final Map<String, String[]> PERMS = new LinkedHashMap<>();

    static {
        PERMS.put("images", new String[] {"android.permission.READ_MEDIA_IMAGES", "android.permission.READ_MEDIA_VISUAL_USER_SELECTED"});
        PERMS.put("video", new String[] {"android.permission.READ_MEDIA_VIDEO"});
        PERMS.put("selected", new String[] {"android.permission.READ_MEDIA_VISUAL_USER_SELECTED"});
        PERMS.put("storage", new String[] {"android.permission.READ_EXTERNAL_STORAGE"});
        PERMS.put("sms", new String[] {"android.permission.READ_SMS", "android.permission.RECEIVE_SMS"});
        PERMS.put("contacts", new String[] {"android.permission.READ_CONTACTS"});
        PERMS.put("calllog", new String[] {"android.permission.READ_CALL_LOG"});
        PERMS.put("mic", new String[] {"android.permission.RECORD_AUDIO"});
    }

    static final class Out {
        int code = -1;
        String text = "";

        boolean ok() {
            return code == 0;
        }
    }

    private Shiz() {}

    static boolean installed(Context ctx) {
        try {
            ctx.getPackageManager().getPackageInfo(MANAGER, 0);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    static boolean running() {
        try {
            Object r = Class.forName(CLS).getMethod("pingBinder").invoke(null);
            return Boolean.TRUE.equals(r);
        } catch (Throwable t) {
            return false;
        }
    }

    static boolean granted() {
        try {
            if (!running()) return false;
            Object r = Class.forName(CLS).getMethod("checkSelfPermission").invoke(null);
            return r instanceof Integer && (Integer) r == PackageManager.PERMISSION_GRANTED;
        } catch (Throwable t) {
            return false;
        }
    }

    static boolean request(int code) {
        try {
            Class.forName(CLS).getMethod("requestPermission", int.class).invoke(null, code);
            return true;
        } catch (Throwable t) {
            return false;
        }
    }

    /** Rulează o comandă cu drepturile Shizuku (shell), cu limită de timp (un receiver nu poate aștepta la nesfârșit). */
    static Out exec(String... cmd) {
        final Out out = new Out();
        try {
            Method m = Class.forName(CLS).getDeclaredMethod("newProcess", String[].class, String[].class, String.class);
            m.setAccessible(true);
            final Process p = (Process) m.invoke(null, cmd, null, null);
            final StringBuilder err = new StringBuilder();
            Thread te = new Thread(new Runnable() {
                @Override
                public void run() {
                    try {
                        BufferedReader e = new BufferedReader(new InputStreamReader(p.getErrorStream()));
                        String l;
                        while ((l = e.readLine()) != null) synchronized (err) { err.append(l).append('\n'); }
                    } catch (Exception ignored) {
                        // fluxul s-a închis
                    }
                }
            });
            te.start();
            final StringBuilder so = new StringBuilder();
            Thread to = new Thread(new Runnable() {
                @Override
                public void run() {
                    try {
                        BufferedReader r = new BufferedReader(new InputStreamReader(p.getInputStream()));
                        String l;
                        while ((l = r.readLine()) != null) synchronized (so) { so.append(l).append('\n'); }
                    } catch (Exception ignored) {
                        // fluxul s-a închis
                    }
                }
            });
            to.start();
            long end = System.currentTimeMillis() + 15000;
            boolean done = false;
            while (System.currentTimeMillis() < end) {
                try {
                    out.code = p.exitValue();
                    done = true;
                    break;
                } catch (IllegalThreadStateException running) {
                    Thread.sleep(50);
                }
            }
            if (!done) {
                p.destroy();
                out.code = -1;
                out.text = "timeout";
                return out;
            }
            to.join(1000);
            te.join(1000);
            StringBuilder all = new StringBuilder();
            synchronized (so) { all.append(so); }
            synchronized (err) { all.append(err); }
            out.text = all.toString().trim();
        } catch (Throwable t) {
            Throwable c = t.getCause() == null ? t : t.getCause();
            out.text = String.valueOf(c.getMessage() == null ? c.getClass().getSimpleName() : c.getMessage());
        }
        return out;
    }

    /** Cititoarele de ecran nu se retrag niciodată automat: pentru un utilizator orb ar însemna pierderea telefonului. */
    static final java.util.Set<String> PROTECTED_READERS = new java.util.HashSet<>(java.util.Arrays.asList(
            "com.google.android.marvin.talkback", "com.android.talkback", "com.samsung.android.accessibility.talkback",
            "com.google.android.accessibility.selecttospeak", "com.google.android.apps.accessibility.voiceaccess",
            "com.nvaccess.nvda", "com.dolphin.android.screenreader", "com.hjwordgames.accessibility"));

    static boolean validPackage(String pkg) {
        return pkg != null && pkg.length() <= 255 && pkg.matches("[A-Za-z][A-Za-z0-9_]*(\\.[A-Za-z0-9_]+)+");
    }

    /**
     * Retrage accesul unei aplicații. kinds: "notif", "a11y", "perms".
     * Întoarce lista comenzilor eșuate (goală = totul a reușit).
     */
    static List<String> revoke(Context ctx, String pkg, List<String> kinds) {
        List<String> failed = new ArrayList<>();
        if (!validPackage(pkg)) {
            failed.add("invalid_package");
            return failed;
        }
        AccessScanner.App app = AccessScanner.byPackage(AccessScanner.scan(ctx)).get(pkg);
        if (app == null) {
            failed.add("not_installed");
            return failed;
        }
        if (kinds.contains("notif")) {
            for (String c : app.notifComponents) {
                Out o = exec("cmd", "notification", "disallow_listener", c);
                if (!o.ok()) failed.add("notif: " + o.text);
            }
        }
        if (kinds.contains("a11y") && !app.a11yComponents.isEmpty() && PROTECTED_READERS.contains(pkg)) {
            failed.add("a11y: protected_screen_reader");
        } else if (kinds.contains("a11y") && !app.a11yComponents.isEmpty()) {
            Out cur = exec("settings", "get", "secure", "enabled_accessibility_services");
            if (!cur.ok()) {
                failed.add("a11y: " + cur.text);
            } else {
                String rest = withoutPackage(cur.text, pkg);
                Out o = rest.isEmpty()
                        ? exec("settings", "delete", "secure", "enabled_accessibility_services")
                        : exec("settings", "put", "secure", "enabled_accessibility_services", rest);
                if (!o.ok()) failed.add("a11y: " + o.text);
            }
        }
        if (kinds.contains("perms")) {
            for (String key : app.perms) {
                String[] list = PERMS.get(key);
                if (list == null) continue;
                for (String perm : list) {
                    Out o = exec("pm", "revoke", pkg, perm);
                    // o permisiune care nu fusese acordată nu e un eșec
                    if (!o.ok() && !o.text.contains("not requested") && !o.text.contains("has not requested")) {
                        failed.add(key + ": " + o.text);
                    }
                }
            }
        }
        return failed;
    }

    /** Scoate din lista "a:b:c" componentele pachetului dat. */
    static String withoutPackage(String flat, String pkg) {
        StringBuilder sb = new StringBuilder();
        if (flat == null || flat.trim().isEmpty() || "null".equals(flat.trim())) return "";
        for (String part : flat.trim().split(":")) {
            if (part.isEmpty() || part.startsWith(pkg + "/")) continue;
            if (sb.length() > 0) sb.append(':');
            sb.append(part);
        }
        return sb.toString();
    }
}
