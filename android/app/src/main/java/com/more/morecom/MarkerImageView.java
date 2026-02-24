package com.more.morecom;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.drawable.BitmapDrawable;
import android.graphics.drawable.Drawable;
import androidx.appcompat.widget.AppCompatImageView;
import com.bumptech.glide.Glide;
import com.bumptech.glide.load.resource.bitmap.CircleCrop;
import com.bumptech.glide.request.target.CustomTarget;
import com.bumptech.glide.request.transition.Transition;

public class MarkerImageView extends AppCompatImageView {
    public MarkerImageView(Context context) {
        super(context);
        setScaleType(ScaleType.CENTER_CROP);
    }

    public void loadImage(String url) {
        if (url == null || url.isEmpty()) {
            return;
        }

        Glide.with(getContext())
            .asBitmap()
            .load(url)
            .transform(new CircleCrop()) // Apply circular crop
            .into(new CustomTarget<Bitmap>() {
                @Override
                public void onResourceReady(Bitmap bitmap, Transition<? super Bitmap> transition) {
                    setImageBitmap(bitmap);
                    requestLayout(); // Trigger marker recapture
                }

                @Override
                public void onLoadCleared(Drawable placeholder) {
                }
            });
    }
}
