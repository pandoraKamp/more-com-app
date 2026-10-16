# Ticketing.Web — Required API Changes for Mobile App

## Problem

The mobile app calls `GET /_api/playdetails/getevents?eventGroupCode=...` to render the event dates list. The current response is missing two fields the app needs per date row:

1. **Play title** — e.g. "PANATHINAIKOS AKTOR ATHENS - HAPOEL IBI TEL AVIV" (per-date, varies in multi-play event groups like sports)
2. **Venue address** — e.g. "Λ. Κηφισίας 37, Μαρούσι 151 23"

These fields exist on the server-side models but are simply not included in the `GetEvents` response.

---

## File to Change

**`App_Code/VBCode/Controllers/PlayDetailsController.vb`**
Function: `GetEvents` (line 50)

---

## Current Response Shape

```vb
Dim props = New EventProperties(ev.Id) With {
    .EventId = ev.Id,
    .IsStreaming = ev.Play.IsStreaming,
    .ProducerId = ev.Play.Producer.Id,
    .VenueId = ev.Venue.Id,
    .VenueMapUrl = ev.Venue.MapUrl,
    .VenueName = ev.Venue.Name,
    .VenueLatitude = ev.Venue.Latitude,
    .VenueLongitude = ev.Venue.Longitude,
    .HasNumberedSeats = ev.HasNumberedSeats,
    .HasTwoLevelFoolrplan = ev.Venue.HasTwoLevelFloorplan,
    .HasUnnumberedSections = ev.Venue.HasUnnumberedSections,
    .SoldOut = ev.IsSoldout,
    .EventDate = ev.EventDate,
    .EventEndDate = ev.EventEndDate
}
```

---

## Required Change

Add two properties to the `EventProperties` initializer:

```vb
Dim props = New EventProperties(ev.Id) With {
    .EventId = ev.Id,
    .IsStreaming = ev.Play.IsStreaming,
    .ProducerId = ev.Play.Producer.Id,
    .VenueId = ev.Venue.Id,
    .VenueMapUrl = ev.Venue.MapUrl,
    .VenueName = ev.Venue.Name,
    .VenueCity = ev.Venue.City,        ' ADD THIS
    .VenueAddress = ev.Venue.Address,  ' ADD THIS
    .PlayTitle = ev.Play.GetTitle(),   ' ADD THIS
    .VenueLatitude = ev.Venue.Latitude,
    .VenueLongitude = ev.Venue.Longitude,
    .HasNumberedSeats = ev.HasNumberedSeats,
    .HasTwoLevelFoolrplan = ev.Venue.HasTwoLevelFloorplan,
    .HasUnnumberedSections = ev.Venue.HasUnnumberedSections,
    .SoldOut = ev.IsSoldout,
    .EventDate = ev.EventDate,
    .EventEndDate = ev.EventEndDate
}
```

Also add the corresponding properties to the `EventProperties` class (wherever it is defined):

```vb
Public Property VenueCity As String
Public Property VenueAddress As String
Public Property PlayTitle As String
```

> **Note on `Play.GetTitle()`**: This already calls `dbo.Play_GetTitle_v2` and is used elsewhere (e.g. `SchedulerPlay.vb` line 122). It respects the current UI language. If performance is a concern for large event groups, the titles could be batch-loaded — but for typical event group sizes this is fine.

---

## What the App Will Do With These Fields

Once the fields are in the response, the app (`src/api/eventDetails.ts`) will map them to the date row and display:

- **Row primary label**: `playTitle` — the per-date match/show name
- **Row secondary label**: `venueName`, `venueCity`, `venueAddress`

The event group title (`content.title` from `getvalue`) will remain in the screen header, while per-date titles will appear per row — matching the web's scheduler widget behavior.

---

## Bonus: Availability Percentage (optional, lower priority)

The web widget shows a green/orange/red left border based on `availability-percentage` per date (from the server-embedded `SchedulerData` JSON). The mobile app currently only has `soldOut: boolean` so it can only show green/red.

To get parity, also add to `EventProperties`:

```vb
Public Property AvailabilityPercentage As Integer  ' 0–100
```

And in the controller:

```vb
.AvailabilityPercentage = ev.AvailabilityPercentage  ' check exact property name on PlayEvent
```

This is the same value used by `SchedulerEvent.AvailabilityPercentage` (defined in `App_Code/VBCode/ModelV2/Scheduler/SchedulerEvent.vb` line 57).
