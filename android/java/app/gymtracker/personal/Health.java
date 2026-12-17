package app.gymtracker.personal;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.health.connect.AggregateRecordsGroupedByPeriodResponse;
import android.health.connect.AggregateRecordsRequest;
import android.health.connect.HealthConnectException;
import android.health.connect.HealthConnectManager;
import android.health.connect.HealthPermissions;
import android.health.connect.LocalTimeRangeFilter;
import android.health.connect.datatypes.AggregationType;
import android.health.connect.datatypes.DataOrigin;
import android.health.connect.datatypes.NutritionRecord;
import android.health.connect.datatypes.StepsRecord;
import android.os.OutcomeReceiver;
import android.util.Log;
import java.time.LocalDate;
import java.time.Period;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.function.Consumer;
import org.json.JSONException;
import org.json.JSONObject;

/** Reads daily steps and calories eaten from Health Connect. Needs Android 14. Never writes. */
class Health {
    static final String SAMSUNG = "com.sec.android.app.shealth";
    static final String HEALTHIFY = "com.healthifyme.basic";

    private final Activity app;

    Health(Activity app) { this.app = app; }

    private boolean may(String permission) {
        return app.checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED;
    }

    void ask(int code) {
        app.requestPermissions(new String[] {HealthPermissions.READ_STEPS, HealthPermissions.READ_NUTRITION}, code);
    }

    boolean openSettings() {
        Intent[] ways = {
            new Intent("android.health.connect.action.HEALTH_HOME_SETTINGS"),
            new Intent(HealthConnectManager.ACTION_MANAGE_HEALTH_PERMISSIONS)
                    .putExtra(Intent.EXTRA_PACKAGE_NAME, app.getPackageName()),
        };
        for (Intent i : ways) {
            try {
                app.startActivity(i);
                return true;
            } catch (ActivityNotFoundException | SecurityException e) {
                // Try the next way in.
            }
        }
        return false;
    }

    /** Whether another app can put this kind of data into Health Connect. */
    private String sharing(String pack, String permission) {
        try {
            PackageInfo p = app.getPackageManager().getPackageInfo(pack, PackageManager.GET_PERMISSIONS);
            if (p.requestedPermissions != null)
                for (int i = 0; i < p.requestedPermissions.length; i++)
                    if (permission.equals(p.requestedPermissions[i]))
                        return (p.requestedPermissionsFlags[i] & PackageInfo.REQUESTED_PERMISSION_GRANTED) != 0
                                ? "on" : "off";
            return "cannot";
        } catch (PackageManager.NameNotFoundException e) {
            return "missing";
        }
    }

    /** Sends everything found to the screens, as JSON text. */
    void read(Consumer<String> done) {
        JSONObject out = new JSONObject();
        JSONObject days = new JSONObject();
        boolean steps = may(HealthPermissions.READ_STEPS);
        boolean food = may(HealthPermissions.READ_NUTRITION);
        try {
            out.put("steps", steps).put("food", food).put("days", days)
                    .put("samsung", sharing(SAMSUNG, HealthPermissions.WRITE_STEPS))
                    .put("healthify", sharing(HEALTHIFY, HealthPermissions.WRITE_NUTRITION));
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
        Runnable finish = () -> done.accept(out.toString());
        Runnable readFood = () -> {
            if (!food) finish.run();
            else daily(NutritionRecord.ENERGY_TOTAL, null, list -> {
                Set<DataOrigin> from = new HashSet<>();
                for (AggregateRecordsGroupedByPeriodResponse<android.health.connect.datatypes.units.Energy> r : list)
                    from.addAll(r.getDataOrigins(NutritionRecord.ENERGY_TOTAL));
                // Samsung Health can pass on food it got from another app, which would count it twice.
                Set<DataOrigin> others = new HashSet<>();
                for (DataOrigin o : from) if (!SAMSUNG.equals(o.getPackageName())) others.add(o);
                if (others.isEmpty() || others.size() == from.size()) {
                    food(list, days);
                    finish.run();
                } else daily(NutritionRecord.ENERGY_TOTAL, others, only -> {
                    food(only, days);
                    finish.run();
                }, out, finish);
            }, out, finish);
        };
        if (!steps) readFood.run();
        else daily(StepsRecord.STEPS_COUNT_TOTAL, null, list -> {
            for (AggregateRecordsGroupedByPeriodResponse<Long> r : list)
                put(days, r.getStartTime().toLocalDate(), "steps", r.get(StepsRecord.STEPS_COUNT_TOTAL));
            readFood.run();
        }, out, readFood);
    }

    private static void food(
            List<AggregateRecordsGroupedByPeriodResponse<android.health.connect.datatypes.units.Energy>> list,
            JSONObject days) {
        for (AggregateRecordsGroupedByPeriodResponse<android.health.connect.datatypes.units.Energy> r : list) {
            android.health.connect.datatypes.units.Energy e = r.get(NutritionRecord.ENERGY_TOTAL);
            // Android counts in small calories. Food labels use kilocalories.
            if (e != null) put(days, r.getStartTime().toLocalDate(), "kcal", Math.round(e.getInCalories() / 1000));
        }
    }

    private static void put(JSONObject days, LocalDate day, String name, Long n) {
        if (n == null || n <= 0) return;
        try {
            JSONObject d = days.optJSONObject(day.toString());
            if (d == null) days.put(day.toString(), d = new JSONObject());
            d.put(name, n.longValue());
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
    }

    private <T> void daily(AggregationType<T> type, Set<DataOrigin> only,
            Consumer<List<AggregateRecordsGroupedByPeriodResponse<T>>> done, JSONObject out, Runnable failed) {
        Consumer<Exception> fail = e -> {
            Log.w("GymTracker", "Health Connect could not be read", e);
            try {
                out.put("failed", true);
            } catch (JSONException x) {
                throw new IllegalStateException(x);
            }
            failed.run();
        };
        try {
            LocalDate today = LocalDate.now();
            AggregateRecordsRequest.Builder<T> b = new AggregateRecordsRequest.Builder<T>(
                    new LocalTimeRangeFilter.Builder().setStartTime(today.minusDays(29).atStartOfDay())
                            .setEndTime(today.plusDays(1).atStartOfDay()).build()).addAggregationType(type);
            if (only != null) for (DataOrigin o : only) b.addDataOriginsFilter(o);
            app.getSystemService(HealthConnectManager.class).aggregateGroupByPeriod(b.build(), Period.ofDays(1),
                    app.getMainExecutor(), new OutcomeReceiver<>() {
                        @Override
                        public void onResult(List<AggregateRecordsGroupedByPeriodResponse<T>> r) { done.accept(r); }

                        @Override
                        public void onError(HealthConnectException e) { fail.accept(e); }
                    });
        } catch (RuntimeException e) {
            fail.accept(e);
        }
    }
}
