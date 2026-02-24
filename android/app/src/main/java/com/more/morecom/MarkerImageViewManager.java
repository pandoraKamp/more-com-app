package com.more.morecom;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import com.facebook.react.uimanager.SimpleViewManager;
import com.facebook.react.uimanager.ThemedReactContext;
import com.facebook.react.uimanager.annotations.ReactProp;

public class MarkerImageViewManager extends SimpleViewManager<MarkerImageView> {
    public static final String REACT_CLASS = "MarkerImageView";

    @Override
    @NonNull
    public String getName() {
        return REACT_CLASS;
    }

    @Override
    @NonNull
    public MarkerImageView createViewInstance(@NonNull ThemedReactContext context) {
        return new MarkerImageView(context);
    }

    @ReactProp(name = "source")
    public void setSource(MarkerImageView view, @Nullable String source) {
        if (source != null) {
            view.loadImage(source);
        }
    }
}
