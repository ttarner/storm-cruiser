package io.github.ttarner.stormcruiser;

import android.os.Bundle;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

/** The game in a window of its own. Back does what Escape does in the game, and leaves from the main menu. */
public class MainActivity extends BridgeActivity {

    private static final String BACK =
        "(() => { const at = i => document.getElementById(i), root = document.documentElement;" +
        " if (!root.classList.contains('ready') || root.classList.contains('title') && at('sheet').hidden && !root.classList.contains('port')) return true;" +
        " (document.activeElement || document.body).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true })); return false; })()";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView page = getBridge() == null ? null : getBridge().getWebView();
                if (page == null) moveTaskToBack(true);
                else page.evaluateJavascript(BACK, leave -> { if (!"false".equals(leave)) moveTaskToBack(true); });
            }
        });
    }
}
