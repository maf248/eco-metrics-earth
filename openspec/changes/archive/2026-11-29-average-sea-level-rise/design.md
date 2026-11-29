## Decisions

`deriveSeaLevelRise` stays a pure web function over the payload, with no API or shared type change. The average of a year is the mean of its 12 monthly means, each over the observations of every mission in that month, so months or overlapping missions with more observations do not weigh more. The payload's `annual` means are not used: they are per mission and include partly covered years.

A linear regression was not used: the published trend, already shown next to the figure, is that. An acceleration is out of scope.
