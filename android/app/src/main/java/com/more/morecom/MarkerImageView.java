package com.more.morecom;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.drawable.Drawable;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.widget.AppCompatImageView;
import com.bumptech.glide.Glide;
import com.bumptech.glide.load.resource.bitmap.CircleCrop;
import com.bumptech.glide.request.RequestOptions;
import com.bumptech.glide.request.target.CustomTarget;
import com.bumptech.glide.request.transition.Transition;

public class MarkerImageView extends AppCompatImageView {
    // Markers render at 40dp. At XXHDPI (3x) that is 120px — cap decode size here
    // so Glide never holds a full-resolution bitmap (which can be 500px+ from the server)
    // in memory for a thumbnail-sized view.
    private static final int MARKER_SIZE_PX = 120;

    private CustomTarget<Bitmap> currentTarget;

    public MarkerImageView(Context context) {
        super(context);
        setScaleType(ScaleType.CENTER_CROP);
    }

    public void loadImage(String url) {
        // Cancel any in-flight request before starting a new one
        if (currentTarget != null) {
            Glide.with(getContext()).clear(currentTarget);
            currentTarget = null;
        }

        if (url == null || url.isEmpty()) {
            return;
        }

        currentTarget = new CustomTarget<Bitmap>() {
            @Override
            public void onResourceReady(@NonNull Bitmap bitmap, @Nullable Transition<? super Bitmap> transition) {
                setImageBitmap(bitmap);
                requestLayout(); // Trigger marker recapture
            }

            @Override
            public void onLoadCleared(@Nullable Drawable placeholder) {
                // Release the bitmap reference so it can be GC'd
                setImageBitmap(null);
            }
        };

        Glide.with(getContext())
            .asBitmap()
            .load(url)
            .apply(new RequestOptions()
                .override(MARKER_SIZE_PX, MARKER_SIZE_PX)
                .transform(new CircleCrop()))
            .into(currentTarget);
    }

    @Override
    protected void onDetachedFromWindow() {
        super.onDetachedFromWindow();
        // Cancel request and release bitmap when the marker view is removed
        if (currentTarget != null) {
            Glide.with(getContext()).clear(currentTarget); // triggers onLoadCleared → setImageBitmap(null)
            currentTarget = null;
        }
    }
}
