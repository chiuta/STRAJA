package tf.trom.straja;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.view.accessibility.AccessibilityNodeInfo;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

import java.util.concurrent.atomic.AtomicInteger;

/**
 * Oglinda: un ecran nativ care numără de câte ori un client de accesibilitate îi cere conținutul.
 * Sistemul construiește AccessibilityNodeInfo doar când un serviciu chiar interoghează ecranul.
 */
public class MirrorActivity extends Activity {

    private final AtomicInteger reads = new AtomicInteger();
    private final AtomicInteger actions = new AtomicInteger();
    private int touches;
    private long started;
    private TextView counter;
    private String countLabel = "";
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable tick = new Runnable() {
        @Override
        public void run() {
            if (counter != null) counter.setText(countLabel + " " + reads.get());
            handler.postDelayed(this, 500);
        }
    };
    private final Runnable end = new Runnable() {
        @Override
        public void run() {
            finishWithResult();
        }
    };

    /** Text care anunță fiecare interogare făcută de un serviciu de accesibilitate. */
    private final class ProbeText extends TextView {
        ProbeText(Context c) {
            super(c);
        }

        @Override
        public void onInitializeAccessibilityNodeInfo(AccessibilityNodeInfo info) {
            super.onInitializeAccessibilityNodeInfo(info);
            reads.incrementAndGet();
        }

        @Override
        public boolean performAccessibilityAction(int action, Bundle arguments) {
            actions.incrementAndGet();
            return super.performAccessibilityAction(action, arguments);
        }
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (Watcher.prefs(this).getBoolean("secure", true)) {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        }
        Intent in = getIntent();
        int seconds = Math.max(5, Math.min(120, in.getIntExtra("seconds", 20)));
        countLabel = text(in, "count", "Content requests so far:");

        int pad = (int) (24 * getResources().getDisplayMetrics().density);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER_HORIZONTAL);
        root.setPadding(pad, pad * 2, pad, pad);
        root.setBackgroundColor(Color.rgb(11, 18, 22));

        TextView title = new TextView(this);
        title.setText(text(in, "title", "Do not touch the screen"));
        title.setTextSize(22);
        title.setTextColor(Color.WHITE);
        title.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        root.addView(title);

        ProbeText probe = new ProbeText(this);
        probe.setText(text(in, "text", "Private note"));
        probe.setTextSize(18);
        probe.setTextColor(Color.rgb(200, 220, 230));
        probe.setPadding(0, pad, 0, pad);
        root.addView(probe);

        counter = new TextView(this);
        counter.setTextSize(18);
        counter.setTextColor(Color.rgb(77, 208, 225));
        // contorul nu trebuie să producă el însuși evenimente de accesibilitate
        counter.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        counter.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_NONE);
        root.addView(counter);

        Button done = new Button(this);
        done.setText(text(in, "done", "Done"));
        done.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                finishWithResult();
            }
        });
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        lp.topMargin = pad;
        root.addView(done, lp);

        setContentView(root);
        started = SystemClock.elapsedRealtime();
        handler.post(tick);
        handler.postDelayed(end, seconds * 1000L);
    }

    private static String text(Intent in, String key, String def) {
        String v = in.getStringExtra(key);
        return v == null || v.isEmpty() ? def : v;
    }

    @Override
    public boolean dispatchTouchEvent(MotionEvent ev) {
        if (ev.getAction() == MotionEvent.ACTION_DOWN) touches++;
        return super.dispatchTouchEvent(ev);
    }

    private void finishWithResult() {
        handler.removeCallbacks(tick);
        handler.removeCallbacks(end);
        Intent out = new Intent();
        out.putExtra("reads", reads.get());
        out.putExtra("actions", actions.get());
        out.putExtra("touches", touches);
        out.putExtra("ms", SystemClock.elapsedRealtime() - started);
        setResult(RESULT_OK, out);
        finish();
    }

    @Override
    public void onBackPressed() {
        finishWithResult();
    }

    @Override
    protected void onDestroy() {
        handler.removeCallbacks(tick);
        handler.removeCallbacks(end);
        super.onDestroy();
    }
}
