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

    /** Rulează o comandă cu drepturile Shizuku (shell). */
    static Out exec(String... cmd) {
        Out out = new Out();
        try {
            Method m = Class.forName(CLS).getDeclaredMethod("newProcess", String[].class, String[].class, String.class);
            m.setAccessible(true);
            Process p = (Process) m.invoke(null, cmd, null, null);
            StringBuilder sb = new StringBuilder();
            BufferedReader r = new BufferedReader(new InputStreamReader(p.getInputStream()));
            String line;
            while ((line = r.readLine()) != null) sb.append(line).append('\n');
            BufferedReader e = new BufferedReader(new InputStreamReader(p.getErrorStream()));
            while ((line = e.readLine()) != null) sb.append(line).append('\n');
            out.code = p.waitFor();
            out.text = sb.toString().trim();
        } catch (Throwable t) {
            Throwable c = t.getCause() == null ? t : t.getCause();
            out.text = String.valueOf(c.getMessage() == null ? c.getClass().getSimpleName() : c.getMessage());
        }
        return out;
    }

    /**
     * Retrage accesul unei aplicații. kinds: "notif", "a11y", "perms".
     * Întoarce lista comenzilor eșuate (goală = totul a reușit).
     */
    static List<String> revoke(Context ctx, String pkg, List<String> kinds) {
        List<String> failed = new ArrayList<>();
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
        if (kinds.contains("a11y") && !app.a11yComponents.isEmpty()) {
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
