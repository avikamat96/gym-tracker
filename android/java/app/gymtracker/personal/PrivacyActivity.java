package app.gymtracker.personal;

import android.app.Activity;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
import android.widget.ScrollView;
import android.widget.TextView;

/** Health Connect shows this to explain why the app asks to read steps and food. */
public class PrivacyActivity extends Activity {
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        int pad = Math.round(24 * getResources().getDisplayMetrics().density);
        TextView text = new TextView(this);
        text.setTextSize(18);
        text.setLineSpacing(0, 1.3f);
        text.setPadding(pad, pad, pad, pad);
        text.setText("How Gym tracker uses your health data\n\n"
                + "It reads your daily steps and calories eaten, to show them next to your workouts.\n\n"
                + "It never changes anything in Health Connect.\n\n"
                + "The numbers stay on this phone. The app has no internet access. They leave the phone only when you "
                + "choose Share with Claude or Back up.\n\n"
                + "You can turn this off at any time in Health Connect.");
        ScrollView scroll = new ScrollView(this);
        scroll.addView(text);
        setContentView(scroll);
        if (Build.VERSION.SDK_INT >= 30) {
            scroll.setOnApplyWindowInsetsListener((v, insets) -> {
                android.graphics.Insets i = insets.getInsets(
                        WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            });
        }
    }
}
