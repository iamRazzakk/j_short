import React from 'react';
import Image from 'next/image';
import { FaUserCircle } from 'react-icons/fa';
import { getImageUrl } from '../share/imageUrl';

const ProfileIcon = ({ 
  image, 
  size = 40, 
  className = '',
  showBorder = false,
  borderColor = 'border-gray-200',
  hoverEffect = false
}) => {
  const containerClasses = `${className} ${showBorder ? `border-2 ${borderColor}` : ''} ${hoverEffect ? 'group-hover:border-blue-400 transition-colors duration-200' : ''}`;
  
  if (image) {
    return (
      <Image
        src={getImageUrl(image)}
        height={size}
        width={size}
        sizes={`${size}px`}
        alt="Profile"
        style={{ width: `${size}px`, height: `${size}px` }}
        className={`rounded-full object-cover ${containerClasses}`}
        quality={85}
        loading="lazy"
      />
    );
  }
  
  return (
    <FaUserCircle
      size={size}
      className={`text-gray-600 ${hoverEffect ? 'group-hover:text-blue-600 transition-colors duration-200' : ''}`}
    />
  );
};

export default ProfileIcon;