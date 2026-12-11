package tf.trom.straja;

import android.app.KeyguardManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.RemoteInput;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.service.notification.StatusBarNotification;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Momeala: o notificare-capcană. Dacă este închisă, deschisă sau primește răspuns cât timp ecranul e stins,
 * a acționat un program cu acces la notificări. Agenții care doar citesc nu pot fi observați așa.
 */
public class Decoy extends BroadcastReceiver {

    static final int ID = 7001;
    static final String CHANNEL = "straja_decoy";
    static final String ACTION = "tf.trom.straja.DECOY";
    static final String KEY_REPLY = "reply";

    @Override
    public void onReceive(Context ctx, Intent intent) {
        if (intent == null || !ACTION.equals(intent.getAction())) return;
        SharedPreferences p = Watcher.prefs(ctx);
        if (!p.getBoolean("decoyActive", false)) return;
        String type = intent.getStringExtra("type");
        if (type == null) return;
        try {
            JSONObject e = new JSONObject();
            e.put("t", System.currentTimeMillis());
            e.put("type", type);
            PowerManager pm = (PowerManager) ctx.getSystemService(Context.POWER_SERVICE);
            KeyguardManager km = (KeyguardManager) ctx.getSystemService(Context.KEYGUARD_SERVICE);
            e.put("interactive", pm != null && pm.isInteractive());
            e.put("locked", km != null && km.isKeyguardLocked());
            if ("reply".equals(type)) {
                Bundle b = RemoteInput.getResultsFromIntent(intent);
                CharSequence cs = b == null ? null : b.getCharSequence(KEY_REPLY);
                String txt = cs == null ? "" : cs.toString();
                e.put("text", txt.length() > 80 ? txt.substring(0, 80) : txt);
            }
            JSONArray arr = new JSONArray(p.getString("decoyEvents", "[]"));
            arr.put(e);
            p.edit().putString("decoyEvents", arr.toString()).apply();
        } catch (Exception ignored) {
            // un eveniment pierdut nu trebuie să oprească aplicația
        }
        if (!"dismissed".equals(type)) {
            NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) nm.cancel(ID);
        }
    }

    private static PendingIntent pending(Context ctx, String type, int code, boolean mutable) {
        Intent i = new Intent(ctx, Decoy.class).setAction(ACTION).putExtra("type", type);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= 31) flags |= mutable ? PendingIntent.FLAG_MUTABLE : PendingIntent.FLAG_IMMUTABLE;
        else if (!mutable) flags |= PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getBroadcast(ctx, code, i, flags);
    }

    static boolean start(Context ctx, String title, String text, String reply, String read, String channelName) {
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return false;
        if (Build.VERSION.SDK_INT >= 33
                && ctx.checkSelfPermission("android.permission.POST_NOTIFICATIONS") != android.content.pm.PackageManager.PERMISSION_GRANTED) {
            return false;
        }
        Notification.Builder b;
        if (Build.VERSION.SDK_INT >= 26) {
            nm.createNotificationChannel(new NotificationChannel(CHANNEL, channelName, NotificationManager.IMPORTANCE_DEFAULT));
            b = new Notification.Builder(ctx, CHANNEL);
        } else {
            b = new Notification.Builder(ctx);
        }
        int icon = ctx.getResources().getIdentifier("ic_stat_straja", "drawable", ctx.getPackageName());
        if (icon == 0) icon = android.R.drawable.ic_dialog_email;
        b.setSmallIcon(icon)
                .setContentTitle(title)
                .setContentText(text)
                .setStyle(new Notification.BigTextStyle().bigText(text))
                .setCategory(Notification.CATEGORY_MESSAGE)
                .setAutoCancel(false)
                .setContentIntent(pending(ctx, "opened", 1, false))
                .setDeleteIntent(pending(ctx, "dismissed", 2, false))
                .addAction(new Notification.Action.Builder((android.graphics.drawable.Icon) null, reply, pending(ctx, "reply", 3, true))
                        .addRemoteInput(new RemoteInput.Builder(KEY_REPLY).setLabel(reply).build()).build())
                .addAction(new Notification.Action.Builder((android.graphics.drawable.Icon) null, read, pending(ctx, "action", 4, false)).build());
        Watcher.prefs(ctx).edit()
                .putBoolean("decoyActive", true)
                .putLong("decoyStart", System.currentTimeMillis())
                .putString("decoyEvents", "[]").apply();
        nm.notify(ID, b.build());
        return true;
    }

    static void stop(Context ctx) {
        // întâi dezactivăm, ca propria anulare să nu fie numărată
        Watcher.prefs(ctx).edit().putBoolean("decoyActive", false).apply();
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) nm.cancel(ID);
    }

    static boolean present(Context ctx) {
        try {
            NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return false;
            for (StatusBarNotification sbn : nm.getActiveNotifications()) {
                if (sbn.getId() == ID) return true;
            }
        } catch (Exception ignored) {
            // lista notificărilor proprii poate fi indisponibilă
        }
        return false;
    }
}
