package com.icap.entities;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class InventoryEntity {
    
    private String presentation_id;
    private Integer presentation_batch;
    private String presentation_expiration;
    private Integer presentation_serial;
    private String comments;
    private String update_time;
    private String presentation_name;
    private String recipe_reference;
    private Double units;
    private String c01_id;
    private String c02_id;
    private String c03_id;
    private String c04_id;
    private String c05_id;

}