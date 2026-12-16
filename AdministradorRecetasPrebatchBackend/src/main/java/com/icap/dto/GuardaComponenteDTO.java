package com.icap.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GuardaComponenteDTO {
    
    private Boolean agitationAutomatic;
    private String agitationDuration;
    private Boolean bayonet;
    private Boolean circulate;
    private String comments;
    private Boolean hard;
    private String id;
    private Boolean liquidsTank;
    private Boolean liquidsTank02;
    private Boolean liquidsTank03;
    private Boolean tub;
    private Double mass;
    private String name;
    private Boolean noInventoryValidation;
    private Boolean obsolete;
    private String recipeReference;
    private Double temp;
    private Integer type;
    private Integer version;
    private Double water;

}