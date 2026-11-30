using System.Text.Json.Serialization;

namespace PawPalace.Api.Entities;

public enum ProductCategory
{
    Food,
    Grooming,
    Apparel,
    Toys
}

public enum PetTarget
{
    Dog,
    Cat,
    All
}

public enum PetSpecies
{
    Dog,
    Cat
}

public enum BookingType
{
    Spa,
    Hotel
}

public enum BookingStatus
{
    Pending,
    Confirmed,
    InProgress,
    Completed,
    Cancelled
}

public enum OrderStatus
{
    Pending,
    Confirmed,
    Shipping,
    Delivered,
    Completed,
    Cancelled
}

public enum PaymentMethod
{
    Cod,
    QrTransfer
}

public enum PetGender
{
    Male,
    Female
}

public enum HotelAmenityIconKey
{
    Air,
    Shield,
    Utensils,
    Camera,
    Sparkles,
    Bed,
    Trees,
    Heart
}
