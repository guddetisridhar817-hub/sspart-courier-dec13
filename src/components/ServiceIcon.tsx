import {
  Armchair,
  Bike,
  Camera,
  Car,
  Droplets,
  Flame,
  GraduationCap,
  Hammer,
  Megaphone,
  Package,
  Refrigerator,
  Scissors,
  Shirt,
  Snowflake,
  Stethoscope,
  TestTube2,
  Truck,
  UserCheck,
  WashingMachine,
  Wrench,
  Zap,
} from 'lucide-react';

interface ServiceIconProps {
  serviceId: string;
  className?: string;
}

export function ServiceIcon({serviceId, className = 'w-5 h-5'}: ServiceIconProps) {
  switch (serviceId) {
    case 'courier':
    case 'spot_bike_ride':
      return <Bike className={className} aria-hidden="true" />;
    case 'elec':
      return <Zap className={className} aria-hidden="true" />;
    case 'plumb':
    case 'tech_home_water_tank_cleaning':
      return <Droplets className={className} aria-hidden="true" />;
    case 'ac':
      return <Snowflake className={className} aria-hidden="true" />;
    case 'carp':
      return <Hammer className={className} aria-hidden="true" />;
    case 'wash':
      return <WashingMachine className={className} aria-hidden="true" />;
    case 'physio':
      return <Stethoscope className={className} aria-hidden="true" />;
    case 'home_blood_sample':
      return <TestTube2 className={className} aria-hidden="true" />;
    case 'beauty':
    case 'hairsalon':
      return <Scissors className={className} aria-hidden="true" />;
    case 'dryclean':
      return <Shirt className={className} aria-hidden="true" />;
    case 'tuition':
      return <GraduationCap className={className} aria-hidden="true" />;
    case 'carwash':
      return <Car className={className} aria-hidden="true" />;
    case 'earthmoving':
      return <Truck className={className} aria-hidden="true" />;
    case 'welding':
      return <Flame className={className} aria-hidden="true" />;
    case 'carmech':
      return <Wrench className={className} aria-hidden="true" />;
    case 'bikemech':
      return <Bike className={className} aria-hidden="true" />;
    case 'cctv':
      return <Camera className={className} aria-hidden="true" />;
    case 'driver':
      return <UserCheck className={className} aria-hidden="true" />;
    case 'packers':
      return <Package className={className} aria-hidden="true" />;
    case 'sofa':
      return <Armchair className={className} aria-hidden="true" />;
    case 'fridgepurifier':
      return <Refrigerator className={className} aria-hidden="true" />;
    case 'autoads':
      return <Megaphone className={className} aria-hidden="true" />;
    default:
      return <Wrench className={className} aria-hidden="true" />;
  }
}
