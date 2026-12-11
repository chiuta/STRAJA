package tf.trom.straja;

import android.app.Notification;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.os.Parcelable;
import android.provider.Settings;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Date;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;

/**
 * Ascultător de notificări opțional, activat de utilizator doar pentru două teste:
 *  - proba blindării: caută un cuvânt de test în notificările unei aplicații;
 *  - jurnalul de expunere: numără notificările (pe zi și pe aplicație).
 * Nu păstrează niciodată textul notificărilor; aplicația nu are acces la rețea.
 */
public class ExposureListener extends NotificationListenerService {

    private static final int KEEP_DAYS = 14;

    static boolean enabled(Context ctx) {
        try {
            String flat = Settings.Secure.getString(ctx.getContentResolver(), "enabled_notification_listeners");
            if (flat == null) return false;
            String me = new ComponentName(ctx, ExposureListener.class).flattenToString();
            String meShort = new ComponentName(ctx, ExposureListener.class).flattenToShortString();
            for (String part : flat.split(":")) {
                if (part.equals(me) || part.equals(meShort)) return true;
            }
        } catch (Exception ignored) {
            // setare indisponibilă
        }
        return false;
    }

    static String today() {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
    }

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        try {
            handle(sbn);
        } catch (Throwable ignored) {
            // un ascultător nu are voie să cadă: ar opri și testele următoare
        }
    }

    private void handle(StatusBarNotification sbn) throws Exception {
        if (sbn == null || sbn.getPackageName() == null || sbn.getPackageName().equals(getPackageName())) return;
        Notification n = sbn.getNotification();
        if (n == null || sbn.isOngoing() || (n.flags & Notification.FLAG_GROUP_SUMMARY) != 0) return;
        SharedPreferences p = Watcher.prefs(this);
        String pkg = sbn.getPackageName();
        long now = System.currentTimeMillis();
        String text = null; // citit doar dacă un test are nevoie; nu este salvat nicăieri

        // ---- proba blindării
        if (now < p.getLong("probeUntil", 0)) {
            String target = p.getString("probePkg", "");
            if (target.isEmpty() || target.equals(pkg)) {
                text = visibleText(n);
                String code = norm(p.getString("probeCode", ""));
                boolean hit = !code.isEmpty() && norm(text).contains(code);
                SharedPreferences.Editor e = p.edit().putInt("probeSeen", p.getInt("probeSeen", 0) + 1);
                if (hit) e.putBoolean("probeExposed", true).putString("probeHitPkg", pkg);
                e.apply();
            }
        }

        // ---- jurnalul de expunere
        if (p.getBoolean("journalOn", false)) {
            String scope = p.getString("journalPkgs", "");
            if ("*".equals(scope) || ("," + scope + ",").contains("," + pkg + ",")) {
                if (text == null) text = visibleText(n);
                JSONObject all = new JSONObject(p.getString("journal", "{}"));
                String day = today();
                JSONObject d = all.optJSONObject(day);
                if (d == null) d = new JSONObject();
                JSONArray c = d.optJSONArray(pkg);
                int total = c == null ? 0 : c.optInt(0);
                int withText = c == null ? 0 : c.optInt(1);
                JSONArray nc = new JSONArray();
                nc.put(total + 1);
                nc.put(withText + (text.trim().isEmpty() ? 0 : 1));
                d.put(pkg, nc);
                all.put(day, d);
                prune(all);
                p.edit().putString("journal", all.toString()).apply();
            }
        }
    }

    private static void prune(JSONObject all) {
        List<String> days = new ArrayList<>();
        Iterator<String> it = all.keys();
        while (it.hasNext()) days.add(it.next());
        Collections.sort(days);
        while (days.size() > KEEP_DAYS) all.remove(days.remove(0));
    }

    private static String norm(String s) {
        return s == null ? "" : s.replaceAll("\\s+", "").toLowerCase(Locale.ROOT);
    }

    /** Tot textul pe care un ascultător îl poate vedea într-o notificare. */
    @SuppressWarnings("deprecation")
    static String visibleText(Notification n) {
        StringBuilder sb = new StringBuilder();
        Bundle x = n.extras;
        if (x != null) {
            String[] keys = {Notification.EXTRA_TITLE, Notification.EXTRA_TITLE_BIG, Notification.EXTRA_TEXT,
                    Notification.EXTRA_BIG_TEXT, Notification.EXTRA_SUB_TEXT, Notification.EXTRA_SUMMARY_TEXT,
                    Notification.EXTRA_INFO_TEXT};
            for (String k : keys) {
                CharSequence cs = x.getCharSequence(k);
                if (cs != null) sb.append(cs).append('\n');
            }
            CharSequence[] lines = x.getCharSequenceArray(Notification.EXTRA_TEXT_LINES);
            if (lines != null) for (CharSequence l : lines) if (l != null) sb.append(l).append('\n');
            Parcelable[] msgs = x.getParcelableArray(Notification.EXTRA_MESSAGES);
            if (msgs != null) {
                for (Parcelable m : msgs) {
                    if (m instanceof Bundle) {
                        CharSequence t = ((Bundle) m).getCharSequence("text");
                        if (t != null) sb.append(t).append('\n');
                    }
                }
            }
        }
        if (n.tickerText != null) sb.append(n.tickerText);
        return sb.toString();
    }
}
