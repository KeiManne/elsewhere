"""Dialogue, air and practical effects for Look Up. Run in the film work directory."""
import numpy as np
import studio
from studio import air, rate, render
from score import accelerating
from light import voice, effects
from lookup import TOTAL


def chase():
    effects((0,'burrow',-21,-.23,.741),(4,'breakSand',-24,.12,.71),
            (25,'gust',-28,.28,.83),(39,'rattle',-36,-.3),
            (56,'skiffBrush',-21,.2,.91),(61,'squall',-25,-.24,1.28),
            (84,'shutter',-22,-.07,.921),(91,'switch',-36,.09))
    air(0,2.99,-29,96,417,.14,.19,.56)
    air(.18,2.93,-33,659,3890,-.17,1.49,.83)
    voice(89,'kev',db=-15.93)
    air(3.17,2.92,-36,403,2889,.28,1.27,.72)
    effects((112,'postRun',-42,-.36,.794),(135,'flyby',-29,.33,.946),
            (151,'releaseAir',-31,-.19,.851),(165,'windup',-31,.2,.685),
            (176,'skiffBrush',-22,-.26,.81),(193,'cloud',-26,.21,1.065),
            (213,'corona',-26,-.19,.952))


def streets():
    accelerating(7.36,2.146,-23)
    effects((230,'clutch',-27,-.164,.79),(246,'gear',-25,.21),
            (263,'flyby',-24,-.37,1.42),(278,'ferry',-26,.28,.843),
            (299,'mooring',-36,.26),(304,'bell',-33,-.237,.8),
            (324,'gust',-35,.24,1.27),(335,'shopBell',-32,-.28,1.037))
    air(8.86,3.14,-36,160,3220,-.13,.63,.93)


def bloom():
    air(11.35,3.9,-36,347,1972,.176,.39,.76)
    effects((352,'grass',-33,.15),(368,'grass',-37,.09,.911),
            (384,'stone',-31,-.29,.92),(393,'stone',-29,.15,1.16),
            (401,'wood',-23,-.09,.879),(403,'breakSand',-31,.12,1.26),
            (406,'swim',-26,.128,1.017),(417,'drip',-29,.27,.88),
            (425,'boards',-25,-.19,.77),(428,'windup',-32,.32,1.764),
            (434,'gust',-29,.174,.91))


def race():
    accelerating(14.93,2.69,-25.08,True)
    effects((458,'passing',-29,.32,1.31),(476,'swing',-23,.24),
            (481,'switch',-31,-.21,1.184),(487,'scrape',-27,.21,.751),
            (496,'flyby',-25.5,-.41,1.36),(514,'clutch',-25,-.18,1.213),
            (526,'releaseAir',-29,.18,1.07),(545,'passing',-27.4,-.38,.96))
    air(16.94,2.13,-34,195,2208,.12,.39,.709)


def letter():
    effects((544,'windup',-28,.21,.81),(551,'ignition',-25,-.19,1.206),
            (566,'skiffBrush',-24,.26,.983),(576,'releaseAir',-29,-.18,.923),
            (600,'flyby',-24.3,-.29,.831),(616,'corona',-24,.15,1.221),
            (627,'plating',-29,-.14,.728),(636,'stone',-29,.34,.82),
            (643,'stone',-32,-.25,.924),(651,'card',-27,.23,.76),
            (656,'grate',-29,-.27,.78),(663,'stamp',-20,.06,.87),
            (667,'switch',-30,.21,.85),(671,'gear',-28,.18,1.145),
            (683,'pressure',-26,-.37,.879),(697,'flyby',-24,.26,.74),
            (708,'squall',-29,-.17,1.358),(716,'skiffLand',-24,.32,.84),
            (729,'iceStep',-28,-.31,1.179),(741,'moonBoot',-24,.12,.83),
            (754,'moonBoot',-27.3,-.21,.80),(765,'sleeve',-33,.22,.717),
            (774,'paper',-25.6,-.15,.71),(795,'stamp',-21,.07,.732),
            (796,'wood',-25,-.13,.685),(805,'rattle',-34,.19,.817))
    air(18.13,3.37,-32,185,1102,-.227,.67,.69)
    air(23.1,1.78,-31,430,3790,-.11,.43,.75)
    air(25.57,4.11,-33,81,410,.19,.94,2.3)
    air(26.54,2.486,-37,799,6273,-.267,.31,1.64)


if __name__ == '__main__':
    studio.length = TOTAL * rate // 30
    chase()
    streets()
    bloom()
    race()
    letter()
    for bus in studio.group.values():
        bus[-rate:] *= np.linspace(1.,0.,rate)[:,None]
    render()
