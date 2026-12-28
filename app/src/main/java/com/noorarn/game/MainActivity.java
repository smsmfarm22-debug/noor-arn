package com.noorarn.game;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.credentials.ClearCredentialStateRequest;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CustomCredential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.ClearCredentialException;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.GetCredentialException;

import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.ConsumeParams;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.PurchasesUpdatedListener;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;

import org.json.JSONException;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class MainActivity extends Activity implements PurchasesUpdatedListener {
    /** Must match the product IDs in js/data.js and in Play Console. */
    private static final String[] PRODUCT_IDS = {
            "gems_small", "gems_medium", "gems_large", "starter_pack", "golden_hero"};

    private WebView web;
    private BillingClient billing;
    private final Map<String, ProductDetails> products = new HashMap<>();

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        // Only the bundled game is ever shown, so the native bridge is never exposed to remote pages.
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return true;
            }
        });
        web.addJavascriptInterface(new Bridge(), "NoorNative");
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");

        billing = BillingClient.newBuilder(this)
                .setListener(this)
                .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
                .enableAutoServiceReconnection()
                .build();
    }

    private void js(String call) {
        runOnUiThread(() -> {
            if (web != null) web.evaluateJavascript(call, null);
        });
    }

    private static String q(String value) {
        return JSONObject.quote(value == null ? "" : value);
    }

    /* ---------- Billing ---------- */
    private void connectBilling() {
        if (billing.isReady()) {
            loadProducts();
            restore();
            return;
        }
        billing.startConnection(new BillingClientStateListener() {
            @Override
            public void onBillingSetupFinished(BillingResult result) {
                if (result.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                    loadProducts();
                    restore();
                } else {
                    js("window.onPrices({})");
                }
            }

            @Override
            public void onBillingServiceDisconnected() {
                // The library reconnects automatically.
            }
        });
    }

    private void loadProducts() {
        List<QueryProductDetailsParams.Product> list = new ArrayList<>();
        for (String id : PRODUCT_IDS) {
            list.add(QueryProductDetailsParams.Product.newBuilder()
                    .setProductId(id)
                    .setProductType(BillingClient.ProductType.INAPP)
                    .build());
        }
        billing.queryProductDetailsAsync(
                QueryProductDetailsParams.newBuilder().setProductList(list).build(),
                (result, details) -> runOnUiThread(() -> {
                    JSONObject prices = new JSONObject();
                    for (ProductDetails d : details.getProductDetailsList()) {
                        if (d.getOneTimePurchaseOfferDetails() == null) continue;
                        products.put(d.getProductId(), d);
                        try {
                            prices.put(d.getProductId(), d.getOneTimePurchaseOfferDetails().getFormattedPrice());
                        } catch (JSONException ignored) {
                        }
                    }
                    js("window.onPrices(" + prices + ")");
                }));
    }

    private void restore() {
        if (!billing.isReady()) return;
        billing.queryPurchasesAsync(
                QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build(),
                (result, purchases) -> {
                    if (result.getResponseCode() == BillingClient.BillingResponseCode.OK) deliver(purchases);
                });
    }

    /** Hands completed purchases to the game. Pending ones are delivered once Play confirms them. */
    private void deliver(List<Purchase> purchases) {
        for (Purchase p : purchases) {
            if (p.getPurchaseState() != Purchase.PurchaseState.PURCHASED) continue;
            String profile = p.getAccountIdentifiers() == null
                    ? "" : p.getAccountIdentifiers().getObfuscatedAccountId();
            for (String product : p.getProducts()) {
                js("window.onPurchase(" + q(product) + "," + q(p.getPurchaseToken()) + "," + q(profile) + ")");
            }
        }
    }

    @Override
    public void onPurchasesUpdated(BillingResult result, List<Purchase> purchases) {
        int code = result.getResponseCode();
        if (code == BillingClient.BillingResponseCode.OK && purchases != null) {
            deliver(purchases);
        } else if (code == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED) {
            restore();
        } else if (code != BillingClient.BillingResponseCode.USER_CANCELED) {
            js("window.onShopError(" + q("تعذّر إتمام الشراء") + ")");
        }
    }

    /* ---------- Google account ---------- */
    private void googleSignIn() {
        String clientId = getString(R.string.google_web_client_id).trim();
        if (clientId.isEmpty()) {
            js("window.onGoogleError(" + q("ربط جوجل غير مُعدّ بعد (ينقصه معرّف OAuth)") + ")");
            return;
        }
        GetCredentialRequest request = new GetCredentialRequest.Builder()
                .addCredentialOption(new GetSignInWithGoogleOption.Builder(clientId).build())
                .build();
        CredentialManager.create(this).getCredentialAsync(this, request, null, this::runOnUiThread,
                new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                    @Override
                    public void onResult(GetCredentialResponse response) {
                        Credential c = response.getCredential();
                        if (c instanceof CustomCredential && GoogleIdTokenCredential
                                .TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(c.getType())) {
                            try {
                                GoogleIdTokenCredential g = GoogleIdTokenCredential.createFrom(c.getData());
                                js("window.onGoogleLinked(" + q(g.getId()) + "," + q(g.getDisplayName()) + ")");
                                return;
                            } catch (Exception ignored) {
                            }
                        }
                        js("window.onGoogleError(" + q("تعذّر قراءة حساب جوجل") + ")");
                    }

                    @Override
                    public void onError(GetCredentialException e) {
                        if (e instanceof GetCredentialCancellationException) return;
                        js("window.onGoogleError(" + q("تعذّر تسجيل الدخول إلى جوجل") + ")");
                    }
                });
    }

    private void googleSignOut() {
        CredentialManager.create(this).clearCredentialStateAsync(new ClearCredentialStateRequest(), null,
                this::runOnUiThread, new CredentialManagerCallback<Void, ClearCredentialException>() {
                    @Override
                    public void onResult(Void unused) {
                    }

                    @Override
                    public void onError(ClearCredentialException e) {
                    }
                });
    }

    /* ---------- JavaScript bridge ---------- */
    private class Bridge {
        @JavascriptInterface
        public void ready() {
            runOnUiThread(MainActivity.this::connectBilling);
        }

        @JavascriptInterface
        public void buy(String productId, String profileId) {
            runOnUiThread(() -> {
                ProductDetails d = products.get(productId);
                if (d == null || profileId == null || profileId.isEmpty()) return;
                billing.launchBillingFlow(MainActivity.this, BillingFlowParams.newBuilder()
                        .setProductDetailsParamsList(Collections.singletonList(
                                BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(d).build()))
                        .setObfuscatedAccountId(profileId)
                        .build());
            });
        }

        /** Called only after the game has stored the reward. */
        @JavascriptInterface
        public void finishPurchase(String token, boolean consumable) {
            runOnUiThread(() -> {
                if (!billing.isReady()) return;
                if (consumable) {
                    billing.consumeAsync(ConsumeParams.newBuilder().setPurchaseToken(token).build(),
                            (result, t) -> { });
                } else {
                    billing.acknowledgePurchase(
                            AcknowledgePurchaseParams.newBuilder().setPurchaseToken(token).build(),
                            result -> { });
                }
            });
        }

        @JavascriptInterface
        public void restorePurchases() {
            runOnUiThread(MainActivity.this::restore);
        }

        @JavascriptInterface
        public void signIn() {
            runOnUiThread(MainActivity.this::googleSignIn);
        }

        @JavascriptInterface
        public void signOut() {
            runOnUiThread(MainActivity.this::googleSignOut);
        }
    }

    /* ---------- Lifecycle ---------- */
    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        web.evaluateJavascript("window.onAndroidBack&&window.onAndroidBack()", handled -> {
            if (!"true".equals(handled)) finish();
        });
    }

    @Override
    protected void onPause() {
        web.evaluateJavascript("window.onAppPause&&window.onAppPause()", null);
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        if (billing.isReady()) restore();
    }

    @Override
    protected void onDestroy() {
        billing.endConnection();
        web.destroy();
        web = null;
        super.onDestroy();
    }
}
