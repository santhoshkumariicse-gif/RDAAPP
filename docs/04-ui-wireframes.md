# UI Wireframes — LoadMatch Flutter App

## Design System

- **Primary**: Blue `#1565C0` (logistics trust)
- **Modes**: Light + Dark (Material 3, `ThemeMode` toggle via settings — provider ready)
- **Typography**: Material 3 default scale
- **Components**: Cards, stat tiles, chips for status, FAB for owner actions

## Driver Home

```
┌─────────────────────────────┐
│ LoadMatch · DRIVER    [logout]│
├─────────────────────────────┤
│ ┌──────────┐ ┌──────────┐   │
│ │ Active   │ │ Nearby   │   │
│ │ dispatch │ │ loads    │   │
│ └──────────┘ └──────────┘   │
│ Nearby loads                │
│ ┌─────────────────────────┐ │
│ │ Steel coils BLR→MAA     │ │
│ │ steel · INR 45000    >  │ │
│ └─────────────────────────┘ │
└─────────────────────────────┘
```

## Owner Home

```
┌─────────────────────────────┐
│ LoadMatch · OWNER     [logout]│
├─────────────────────────────┤
│ Stat: Total loads | Published│
│ My loads list + status chips │
│                    [+ New load]│
└─────────────────────────────┘
```

## Admin Home

```
┌─────────────────────────────┐
│ Admin dashboard             │
│ Users | Loads | Revenue KPI │
└─────────────────────────────┘
```

Implemented in `mobile/lib/features/home/screens/`.
