-- DocVault database schema (SQL Server)
-- EF Core will create this automatically via migrations,
-- but this script documents the schema and lets you build manually.

CREATE DATABASE DocVault;
GO
USE DocVault;
GO

CREATE TABLE Users (
    Id            INT IDENTITY(1,1) PRIMARY KEY,
    Email         NVARCHAR(256) NOT NULL,
    PasswordHash  NVARCHAR(MAX) NOT NULL,
    IsPremium     BIT NOT NULL DEFAULT 0,
    CreatedAt     DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

CREATE UNIQUE INDEX IX_Users_Email ON Users(Email);
GO

CREATE TABLE Documents (
    Id          INT IDENTITY(1,1) PRIMARY KEY,
    Name        NVARCHAR(200) NOT NULL,
    Category    NVARCHAR(100) NOT NULL,
    Number      NVARCHAR(100) NULL,
    ExpiryDate  DATETIME2 NOT NULL,
    Notes       NVARCHAR(MAX) NULL,
    CreatedAt   DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    UserId      INT NOT NULL,
    CONSTRAINT FK_Documents_Users FOREIGN KEY (UserId)
        REFERENCES Users(Id) ON DELETE CASCADE
);
GO

CREATE INDEX IX_Documents_UserId ON Documents(UserId);
CREATE INDEX IX_Documents_ExpiryDate ON Documents(ExpiryDate);
GO
