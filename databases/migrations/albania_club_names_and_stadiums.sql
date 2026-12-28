USE db_matchday_manager;

UPDATE tb_league
SET club_name = 'KS Dinamo Tirana',
    shortname = 'DIN',
    stadium_name = 'Elbasan Arena',
    based_city = 'Tirana',
    nickname = 'KS Dinamo Tirana',
    stadium_capacity = '12,800 all-seater'
WHERE id = 'alb-ks-dinamocity';

UPDATE tb_league
SET shortname = 'EGN',
    stadium_name = 'Egnatia Arena',
    based_city = 'Rrogozhinë',
    stadium_capacity = '2,400 seats'
WHERE id = 'alb-ks-egnatia';

UPDATE tb_league
SET club_name = 'AF Elbasani',
    shortname = 'ELB',
    stadium_name = 'Elbasan Arena',
    based_city = 'Elbasan',
    nickname = 'AF Elbasani',
    stadium_capacity = '12,800 all-seater'
WHERE id = 'alb-ks-elbasani';

UPDATE tb_league
SET shortname = 'LAC',
    stadium_name = 'Laçi Stadium',
    based_city = 'Laç',
    stadium_capacity = '2,271 seats'
WHERE id = 'alb-ks-laci';

UPDATE tb_league
SET shortname = 'PAR',
    stadium_name = 'Partizani Complex',
    based_city = 'Tirana',
    stadium_capacity = 'Not listed'
WHERE id = 'alb-ks-partizani';

UPDATE tb_league
SET club_name = 'Skënderbeu Korçë',
    shortname = 'SKK',
    stadium_name = 'Skënderbeu Stadium',
    based_city = 'Korçë',
    nickname = 'Skënderbeu Korçë',
    stadium_capacity = '5,800 seats'
WHERE id = 'alb-ks-skenderbeu';

UPDATE tb_league
SET club_name = 'KS Teuta',
    shortname = 'TEU',
    stadium_name = 'Niko Dovana Stadium',
    based_city = 'Durrës',
    nickname = 'KS Teuta',
    stadium_capacity = 'Around 13,000'
WHERE id = 'alb-ks-teuta';

UPDATE tb_league
SET shortname = 'TIR',
    stadium_name = 'Arena Kombëtare',
    based_city = 'Tirana',
    stadium_capacity = '22,500 all-seater'
WHERE id = 'alb-ks-tirana';

UPDATE tb_league
SET club_name = 'KS Vllaznia Shkoder',
    shortname = 'VLL',
    stadium_name = 'Loro Boriçi Stadium',
    based_city = 'Shkodër',
    nickname = 'KS Vllaznia Shkoder',
    stadium_capacity = '16,022 all-seater'
WHERE id = 'alb-ks-vllaznia';

UPDATE tb_league
SET shortname = 'VOR',
    stadium_name = 'Stadiumi Vora',
    based_city = 'Vora'
WHERE id = 'alb-ks-vora';
