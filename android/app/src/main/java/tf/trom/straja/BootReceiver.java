package tf.trom.straja;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** După repornire, rearmează retragerile automate programate (alarmele se pierd la oprire). */
public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context ctx, Intent intent) {
        if (intent == null || !Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction())) return;
        AutoRevoke.rearm(ctx.getApplicationContext());
    }
}
