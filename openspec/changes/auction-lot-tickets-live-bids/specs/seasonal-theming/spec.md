# Spec Delta

## Purpose

Adds the Christmas decorations that belong to paper tickets: gift-tag lot
numbers and the ribbon edge.

## ADDED Requirements

### Requirement: Seasonal gift-tag lot numbers

While the Christmas layer is active, lot numbers SHALL appear as kraft gift
tags with a printed frame, a translated "LOT" label, a punch hole and twine,
alternating between three cuts: pinked, torn and perforated stub. The lot
number SHALL stay readable and announced, and the tags SHALL NOT move layout
after load.

#### Scenario: Auction grid in season

- **GIVEN** the Christmas layer is active
- **WHEN** a member opens an auction page with six lots
- **THEN** each lot number is a kraft tag and consecutive tickets use different cuts

#### Scenario: No shift when tags arrive

- **GIVEN** the Christmas layer is active
- **WHEN** an auction page loads
- **THEN** the space for each tag is reserved at first paint and no ticket content moves when the tags appear

#### Scenario: Tag label in another locale

- **GIVEN** the Christmas layer is active and the locale is German
- **WHEN** a lot ticket renders
- **THEN** the tag's printed label is the German word for lot and a screen reader announces the lot number

### Requirement: Seasonal ribbon edge on tickets

While the Christmas layer is active, each ticket's top edge SHALL show a
candy-stripe ribbon. The paper colour, bid ink, marker and stamp colours
SHALL stay unchanged.

#### Scenario: Ribbon in season

- **GIVEN** the Christmas layer is active
- **WHEN** a lot ticket renders in light or dark theme
- **THEN** its top edge is a cranberry and fir ribbon and its paper, amounts and stamps keep their year-round colours

### Requirement: Paper decorations leave with the season

When the Christmas layer is inactive, no gift tag, tag filter or ribbon
element SHALL be present, and lot numbers SHALL use the red marker ring.

#### Scenario: Out of season

- **GIVEN** the Christmas layer is inactive
- **WHEN** an auction page renders
- **THEN** lot numbers use the red marker ring and no tag or ribbon element is in the document
