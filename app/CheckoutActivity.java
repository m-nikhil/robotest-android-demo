package com.example.shop;

import android.app.Activity;
import android.os.Bundle;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

public class CheckoutActivity extends Activity {
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        LinearLayout cart = new LinearLayout(this);
        cart.setOrientation(LinearLayout.VERTICAL);
        int pad = (int)(24 * getResources().getDisplayMetrics().density);
        cart.setPadding(pad, pad * 3, pad, pad);
        TextView title = new TextView(this);
        title.setTextSize(28);
        title.setText("Cart");
        cart.addView(title);
        TextView total = new TextView(this);
        total.setText("Notebook   ·   $24.00");
        total.setTextSize(18);
        total.setPadding(0, pad, 0, pad);
        cart.addView(total);
        TextView payment = new TextView(this);
        payment.setText("Saved card · Demo only");
        payment.setPadding(0, 0, 0, pad);
        cart.addView(payment);
        Button order = new Button(this);
        order.setText("Place order");
        order.setAllCaps(false);
        order.setOnClickListener(view -> {
            title.setText("Order confirmed");
            payment.setText("Paid with saved card · Demo only");
            order.setVisibility(android.view.View.GONE);
        });
        cart.addView(order);
        setContentView(cart);
    }
}
