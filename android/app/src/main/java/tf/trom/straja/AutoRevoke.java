package tf.trom.straja;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.SystemClock;
import android.provider.Settings;

import org.json.JSONObject;

import java.util.Arrays;
import java.util.Iterator;
import java.util.List;

/**
 * Acces temporar cu retragere automată: la ora stabilită, STRAJA retrage accesul prin Shizuku.
 * Dacă Shizuku nu e disponibil în acel moment, anunță utilizatorul să o facă manual.
 */
public class AutoRevoke extends BroadcastReceiver {

    static final String ACTION = "tf.trom.straja.AUTO_REVOKE";
    private static final String CHANNEL = "straja_auto";

    private static PendingIntent pending(Context ctx, int id, Intent i) {
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getBroadcast(ctx, id, i, flags);
    }

    static void schedule(Context ctx, int id, long at, String pkg, String label, String title, String okBody, String failBody, String channel) {
        Intent i = new Intent(ctx, AutoRevoke.class).setAction(ACTION)
                .setData(Uri.parse("straja://revoke/" + id))
                .putExtra("id", id).putExtra("pkg", pkg).putExtra("label", label)
                .putExtra("title", title).putExtra("ok", okBody).putExtra("fail", failBody).putExtra("channel", channel);
        i.putExtra("at", at);
        store(ctx, id, i);
        arm(ctx, id, at, i);
    }

    private static void arm(Context ctx, int id, long at, Intent i) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am != null) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending(ctx, id, i));
    }

    // Alarmele se pierd la repornire: programările rămân și în preferințe și se rearmează (sau se execută, dacă au trecut).
    private static synchronized void store(Context ctx, int id, Intent i) {
        try {
            android.content.SharedPreferences p = Watcher.prefs(ctx);
            JSONObject all = new JSONObject(p.getString("autoRevokes", "{}"));
            JSONObject o = new JSONObject();
            for (String k : new String[] {"pkg", "label", "title", "ok", "fail", "channel"}) o.put(k, String.valueOf(i.getStringExtra(k)));
            o.put("at", i.getLongExtra("at", 0));
            all.put(String.valueOf(id), o);
            p.edit().putString("autoRevokes", all.toString()).apply();
        } catch (Exception ignored) {
            // fără persistență programarea merge doar până la repornire
        }
    }

    private static synchronized void forget(Context ctx, int id) {
        try {
            android.content.SharedPreferences p = Watcher.prefs(ctx);
            JSONObject all = new JSONObject(p.getString("autoRevokes", "{}"));
            all.remove(String.valueOf(id));
            p.edit().putString("autoRevokes", all.toString()).apply();
        } catch (Exception ignored) {
            // nimic de uitat
        }
    }

    /** Apelat la pornirea telefonului, din jobul periodic și când se deschide aplicația. */
    static void rearm(final Context ctx) {
        try {
            JSONObject all = new JSONObject(Watcher.prefs(ctx).getString("autoRevokes", "{}"));
            Iterator<String> it = all.keys();
            long now = System.currentTimeMillis();
            while (it.hasNext()) {
                String key = it.next();
                JSONObject o = all.getJSONObject(key);
                final int id = Integer.parseInt(key);
                final Intent i = new Intent(ctx, AutoRevoke.class).setAction(ACTION).setData(Uri.parse("straja://revoke/" + id))
                        .putExtra("id", id).putExtra("pkg", o.optString("pkg")).putExtra("label", o.optString("label"))
                        .putExtra("title", o.optString("title")).putExtra("ok", o.optString("ok"))
                        .putExtra("fail", o.optString("fail")).putExtra("channel", o.optString("channel"));
                long at = o.optLong("at", 0);
                if (at <= now) {
                    forget(ctx, id);
                    new Thread(new Runnable() {
                        @Override
                        public void run() {
                            try {
                                work(ctx.getApplicationContext(), i);
                            } catch (Throwable ignored) {
                                // nu avem cui raporta
                            }
                        }
                    }).start();
                } else {
                    i.putExtra("at", at);
                    arm(ctx, id, at, i);
                }
            }
        } catch (Exception ignored) {
            // preferințe corupte: nimic de rearmat
        }
    }

    static void cancel(Context ctx, int id) {
        Intent i = new Intent(ctx, AutoRevoke.class).setAction(ACTION).setData(Uri.parse("straja://revoke/" + id));
        forget(ctx, id);
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am != null) am.cancel(pending(ctx, id, i));
    }

    @Override
    public void onReceive(final Context ctx, final Intent intent) {
        if (intent == null || !ACTION.equals(intent.getAction())) return;
        final PendingResult res = goAsync();
        new Thread(new Runnable() {
            @Override
            public void run() {
                try {
                    work(ctx.getApplicationContext(), intent);
                } catch (Throwable ignored) {
                    // nu avem cui raporta în fundal
                } finally {
                    res.finish();
                }
            }
        }).start();
    }

    private static void work(Context ctx, Intent in) {
        String pkg = in.getStringExtra("pkg");
        if (pkg == null) return;
        forget(ctx, in.getIntExtra("id", 0));
        // într-un proces abia pornit, legătura cu Shizuku sosește după câteva clipe
        long end = SystemClock.elapsedRealtime() + 6000;
        while (!Shiz.running() && SystemClock.elapsedRealtime() < end) SystemClock.sleep(300);
        boolean ok = false;
        if (Shiz.granted()) {
            List<String> failed = Shiz.revoke(ctx, pkg, Arrays.asList("notif", "a11y", "perms"));
            ok = failed.isEmpty();
        }
        notifyUser(ctx, in, ok);
    }

    private static void notifyUser(Context ctx, Intent in, boolean ok) {
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        if (Build.VERSION.SDK_INT >= 33
                && ctx.checkSelfPermission("android.permission.POST_NOTIFICATIONS") != android.content.pm.PackageManager.PERMISSION_GRANTED) {
            return;
        }
        String label = in.getStringExtra("label");
        String body = String.valueOf(in.getStringExtra(ok ? "ok" : "fail")).replace("{app}", label == null ? "" : label);
        Notification.Builder b;
        if (Build.VERSION.SDK_INT >= 26) {
            String name = in.getStringExtra("channel");
            nm.createNotificationChannel(new NotificationChannel(CHANNEL, name == null ? "STRAJA" : name, NotificationManager.IMPORTANCE_DEFAULT));
            b = new Notification.Builder(ctx, CHANNEL);
        } else {
            b = new Notification.Builder(ctx);
        }
        int icon = ctx.getResources().getIdentifier("ic_stat_straja", "drawable", ctx.getPackageName());
        Intent open = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + in.getStringExtra("pkg")));
        b.setSmallIcon(icon == 0 ? android.R.drawable.ic_dialog_info : icon)
                .setContentTitle(in.getStringExtra("title"))
                .setContentText(body)
                .setStyle(new Notification.BigTextStyle().bigText(body))
                .setAutoCancel(true)
                .setContentIntent(PendingIntent.getActivity(ctx, in.getIntExtra("id", 0), open,
                        PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        nm.notify(8000 + (in.getIntExtra("id", 0) % 1000), b.build());
    }
}
